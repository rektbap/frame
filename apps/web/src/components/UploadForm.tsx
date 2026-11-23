"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { createVideo } from "@/lib/videos/actions";
import { saveAthleteIdentity } from "@/lib/videos/athleteIdentity";
import { startAnalysis } from "@/lib/jobs/client";
import { uploadToStorage } from "@/lib/storage/upload";
import { capturePoster } from "@/lib/video/thumbnail";
import { compressVideo } from "@/lib/video/compress";
import {
  ANALYSIS_GOALS,
  BELT_LEVELS,
  BJJ_POSITIONS,
  GI_TYPES,
  type AnalysisGoal,
  type BeltLevel,
  type GiType,
} from "@frame/core/constants";
import { ATHLETE_ID_ENABLED } from "@/lib/flags";
import {
  AthleteIdentitySection,
  EMPTY_IDENTITY,
  identityError,
  type AthleteIdentityValue,
} from "@/components/athlete/AthleteIdentitySection";

// The final uploaded blob must fit the Storage bucket (50 MB). Larger originals
// are downscaled in the browser first (see lib/video/compress), so the picker
// accepts big phone videos and only the compressed result faces this ceiling.
const MAX_UPLOAD_MB = Number(process.env.NEXT_PUBLIC_MAX_UPLOAD_MB ?? "50");
const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024;
// Guard against absurd inputs; anything under this is compressed when needed.
const MAX_INPUT_BYTES = 3 * 1024 * 1024 * 1024; // 3 GB

// "scramble" and "reset / unclear" aren't meaningful starting positions.
const STARTING_POSITIONS = BJJ_POSITIONS.filter(
  (p) => p !== "scramble" && p !== "reset / unclear",
);

type Phase = "idle" | "compressing" | "uploading" | "saving" | "error";

const SELECT_CLASS =
  "frame-focus-ring min-h-[44px] rounded-[var(--round-input)] border border-line bg-surface px-3 py-2.5 text-sm text-ink outline-none transition-colors focus:border-line-strong";

function extOf(file: File): string {
  const fromName = file.name.split(".").pop();
  if (fromName && /^[a-z0-9]+$/i.test(fromName)) return fromName.toLowerCase();
  const sub = file.type.split("/")[1];
  if (sub === "quicktime") return "mov";
  if (sub) return sub.replace(/[^a-z0-9]/gi, "").toLowerCase() || "mp4";
  return "mp4";
}

// Accept anything the browser tags as a video. Phone galleries (iOS especially)
// sometimes hand back a file with an empty MIME type, so fall back to the
// extension rather than wrongly rejecting a real gallery video.
const VIDEO_EXT = /\.(mp4|m4v|mov|qt|webm|mkv|avi|ogv|3gp|3g2|mpg|mpeg|ts)$/i;
function isVideoFile(f: File): boolean {
  return (
    f.type.startsWith("video/") || (f.type === "" && VIDEO_EXT.test(f.name))
  );
}

function titleFromName(name: string): string {
  const dot = name.lastIndexOf(".");
  return (dot > 0 ? name.slice(0, dot) : name).slice(0, 200);
}

// Position taxonomy values ("knee on belly") → catalog key ("knee_on_belly").
function posKey(value: string): string {
  return value.replace(/\s+/g, "_");
}

export function UploadForm({ initialBelt }: { initialBelt?: string | null }) {
  const router = useRouter();
  const t = useTranslations("upload");
  const tc = useTranslations("common");
  const tGoals = useTranslations("goals");
  const tGi = useTranslations("gi");
  const tBelts = useTranslations("belts");
  const tPos = useTranslations("positions");
  const tId = useTranslations("athleteId");
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  // Did the user author/edit the title, or is it still the filename prefill?
  // Drives title_source so AI auto-naming only ever touches an untouched title.
  const [titleTouched, setTitleTouched] = useState(false);
  const [goal, setGoal] = useState<AnalysisGoal>(ANALYSIS_GOALS[0].value);
  const [belt, setBelt] = useState<BeltLevel | "">(
    (initialBelt ?? "") as BeltLevel | "",
  );
  const [gi, setGi] = useState<GiType | "">("");
  const [position, setPosition] = useState("");
  // Athlete identification (flag-gated). Reset whenever the chosen file changes,
  // since the anchor + captured frame belong to a specific video.
  const [identity, setIdentity] = useState<AthleteIdentityValue>(EMPTY_IDENTITY);

  const [dragging, setDragging] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const busy =
    phase === "compressing" || phase === "uploading" || phase === "saving";

  function pickFile(f: File | undefined | null) {
    setError(null);
    if (!f) return;
    if (!isVideoFile(f)) {
      setError(t("errNotVideo"));
      return;
    }
    if (f.size > MAX_INPUT_BYTES) {
      setError(
        t("errTooLargeInput", {
          size: (f.size / 1024 / 1024 / 1024).toFixed(1),
        }),
      );
      return;
    }
    setFile(f);
    setIdentity(EMPTY_IDENTITY);
    if (!title.trim()) setTitle(titleFromName(f.name));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file || busy) return;
    if (!title.trim()) {
      setError(t("errAddTitle"));
      return;
    }
    // Require a complete identity choice before uploading (flag-gated).
    if (ATHLETE_ID_ENABLED) {
      const idErr = identityError(identity);
      if (idErr) {
        setError(tId(idErr));
        return;
      }
    }
    setError(null);

    const supabase = createClient();
    const [{ data: sessionData }, { data: userData }] = await Promise.all([
      supabase.auth.getSession(),
      supabase.auth.getUser(),
    ]);
    const session = sessionData.session;
    const user = userData.user;
    if (!session || !user) {
      setError(t("errSessionExpired"));
      return;
    }

    const videoId = crypto.randomUUID();
    const thumbPath = `${user.id}/${videoId}.thumb.webp`;

    // Downscale big originals in the browser before upload. BJJ analysis runs at
    // low media resolution, so a ~480p, audio-free clip keeps everything the
    // model uses while fitting the 50 MB bucket. Small clips upload untouched.
    let uploadBlob: Blob = file;
    let ext = extOf(file);
    let mimeType: string | null = file.type || null;
    let uploadSize = file.size;

    if (file.size > MAX_UPLOAD_BYTES) {
      setPhase("compressing");
      setProgress(0);
      const compressed = await compressVideo(file, {
        onProgress: (percent) => setProgress(percent),
      }).catch(() => null);
      if (!compressed) {
        setPhase("error");
        setError(t("errCompressFailed"));
        return;
      }
      if (compressed.blob.size > MAX_UPLOAD_BYTES) {
        setPhase("error");
        setError(
          t("errStillTooLarge", {
            size: (compressed.blob.size / 1024 / 1024).toFixed(0),
            max: MAX_UPLOAD_MB,
          }),
        );
        return;
      }
      uploadBlob = compressed.blob;
      ext = compressed.ext;
      mimeType = compressed.mimeType;
      uploadSize = compressed.blob.size;
    }

    const path = `${user.id}/${videoId}.${ext}`;

    setPhase("uploading");
    setProgress(0);
    // Capture a poster frame from the original (sharper) while the clip uploads —
    // network and canvas work overlap, so it's mostly free. Best-effort: never
    // blocks the upload.
    const posterPromise = capturePoster(file).catch(() => null);
    try {
      await uploadToStorage({
        bucket: "rolls",
        path,
        file: new File([uploadBlob], `${videoId}.${ext}`, {
          type: mimeType ?? "application/octet-stream",
        }),
        accessToken: session.access_token,
        onProgress: (p) => setProgress(p.percent),
      });
    } catch (err) {
      setPhase("error");
      setError(err instanceof Error ? err.message : t("errUploadFailed"));
      return;
    }

    // Upload the captured frame, if any. Cap the wait so an undecodable file
    // can't stall the flow; on failure we just skip the thumbnail.
    let hasThumbnail = false;
    const poster = await Promise.race([
      posterPromise,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 6000)),
    ]);
    if (poster) {
      const { error: thumbErr } = await supabase.storage
        .from("rolls")
        .upload(thumbPath, poster, {
          contentType: poster.type || "image/webp",
          upsert: true,
        });
      hasThumbnail = !thumbErr;
    }

    setPhase("saving");
    const result = await createVideo({
      videoId,
      title: title.trim(),
      ext,
      fileSize: uploadSize,
      mimeType,
      beltLevel: belt || null,
      giType: gi || null,
      startingPosition: position || null,
      analysisGoal: goal,
      hasThumbnail,
      originalFilename: file.name.slice(0, 255),
      titleSource: titleTouched ? "user" : "filename",
    });

    if (result.error) {
      // The file uploaded but the row failed — remove the orphaned objects.
      await supabase.storage
        .from("rolls")
        .remove(hasThumbnail ? [path, thumbPath] : [path]);
      setPhase("error");
      setError(
        result.error === "session"
          ? t("errSessionExpired")
          : t("errSaveFailed"),
      );
      return;
    }

    // Persist the athlete-identity selection (flag-gated). Upload the ring-marked
    // still first (best-effort), then record the selection; the analyze job
    // snapshots it so coaching is attributed to the chosen grappler.
    if (ATHLETE_ID_ENABLED && result.videoId) {
      let hasReferenceFrame = false;
      if (identity.mode === "frame_anchor" && identity.frameBlob) {
        const { error: frameErr } = await supabase.storage
          .from("rolls")
          .upload(`${user.id}/${videoId}.anchor.webp`, identity.frameBlob, {
            contentType: identity.frameBlob.type || "image/webp",
            upsert: true,
          });
        hasReferenceFrame = !frameErr;
      }
      const idRes = await saveAthleteIdentity({
        videoId: result.videoId,
        mode: identity.mode,
        anchorSeconds: identity.anchor?.seconds ?? null,
        anchorXNorm: identity.anchor?.xNorm ?? null,
        anchorYNorm: identity.anchor?.yNorm ?? null,
        description: identity.description.trim() || null,
        hasReferenceFrame,
      });
      if (idRes.error) {
        setPhase("error");
        setError(
          idRes.error === "session"
            ? t("errSessionExpired")
            : t("errSaveFailed"),
        );
        return;
      }
    }

    // Auto-start analysis (core flow: upload → create job → analyze). If this
    // fails, the video still lands on the dashboard with an Analyze button.
    if (result.videoId) {
      await startAnalysis(result.videoId);
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-6">
      <input
        ref={inputRef}
        type="file"
        accept="video/*"
        className="hidden"
        disabled={busy}
        onChange={(e) => pickFile(e.target.files?.[0])}
      />

      {!file ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            pickFile(e.dataTransfer.files?.[0]);
          }}
          className={`frame-focus-ring flex min-h-[220px] w-full flex-col items-center justify-center gap-2 rounded-[var(--round-surface)] border-2 border-dashed px-6 py-12 text-center transition-colors sm:min-h-[260px] ${
            dragging
              ? "border-accent bg-surface-raised"
              : "border-line hover:border-line-strong"
          }`}
        >
          <span
            aria-hidden="true"
            className="mb-1 flex h-11 w-11 items-center justify-center rounded-full border border-line-strong text-muted"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 16V4m0 0L7 9m5-5l5 5M5 20h14"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="text-sm font-medium text-ink">{t("addRoll")}</span>
          <span className="text-sm text-secondary">{t("pickHint")}</span>
          <span className="mt-1 text-xs text-muted">{t("formats")}</span>
        </button>
      ) : (
        <div className="flex items-center justify-between gap-4 rounded-[var(--round-surface)] border border-line bg-surface p-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ink">{file.name}</p>
            <p className="mt-0.5 text-xs text-muted">
              {(file.size / 1024 / 1024).toFixed(1)} MB
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setFile(null);
              setIdentity(EMPTY_IDENTITY);
              setProgress(0);
              if (inputRef.current) inputRef.current.value = "";
            }}
            className="shrink-0 text-sm font-medium text-secondary underline-offset-4 hover:underline disabled:opacity-50"
          >
            {t("replace")}
          </button>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="title" className="text-sm font-medium text-ink">
          {t("labelTitle")}
        </label>
        <input
          id="title"
          type="text"
          value={title}
          maxLength={200}
          disabled={busy}
          placeholder={t("titlePlaceholder")}
          onChange={(e) => {
            setTitle(e.target.value);
            setTitleTouched(true);
          }}
          className={SELECT_CLASS}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="goal" className="text-sm font-medium text-ink">
          {t("labelGoal")}
        </label>
        <select
          id="goal"
          value={goal}
          disabled={busy}
          onChange={(e) => setGoal(e.target.value as AnalysisGoal)}
          className={SELECT_CLASS}
        >
          {ANALYSIS_GOALS.map((g) => (
            <option key={g.value} value={g.value}>
              {tGoals(g.value)}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-3">
        <p className="text-sm font-medium text-ink">
          {t("optionalDetails")}{" "}
          <span className="font-normal text-muted">{t("optionalHint")}</span>
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="flex flex-col gap-1.5 text-sm text-secondary">
            {t("labelBelt")}
            <select
              value={belt}
              disabled={busy}
              onChange={(e) => setBelt(e.target.value as BeltLevel | "")}
              className={SELECT_CLASS}
            >
              <option value="">{tc("notSpecified")}</option>
              {BELT_LEVELS.map((b) => (
                <option key={b} value={b}>
                  {tBelts(b)}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-sm text-secondary">
            {t("labelGi")}
            <select
              value={gi}
              disabled={busy}
              onChange={(e) => setGi(e.target.value as GiType | "")}
              className={SELECT_CLASS}
            >
              <option value="">{tc("notSpecified")}</option>
              {GI_TYPES.map((g) => (
                <option key={g.value} value={g.value}>
                  {tGi(g.value)}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-sm text-secondary">
            {t("labelPosition")}
            <select
              value={position}
              disabled={busy}
              onChange={(e) => setPosition(e.target.value)}
              className={SELECT_CLASS}
            >
              <option value="">{tc("notSpecified")}</option>
              {STARTING_POSITIONS.map((p) => (
                <option key={p} value={p}>
                  {tPos(posKey(p))}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {ATHLETE_ID_ENABLED && file && (
        <AthleteIdentitySection
          file={file}
          value={identity}
          onChange={setIdentity}
          disabled={busy}
        />
      )}

      {(phase === "compressing" || phase === "uploading") && (
        <div className="flex flex-col gap-1.5">
          <div className="h-2 w-full overflow-hidden rounded-[var(--round-chip)] bg-surface-sunken">
            <div
              className="h-full transition-all"
              style={{
                width: `${progress}%`,
                backgroundColor: "var(--signal)",
              }}
            />
          </div>
          <p className="text-xs text-muted">
            {phase === "compressing"
              ? t("progressCompressing", { percent: progress })
              : t("progressUploading", { percent: progress })}
          </p>
          {phase === "compressing" && (
            <p className="text-xs text-muted">{t("compressHint")}</p>
          )}
        </div>
      )}

      {error && (
        <p
          className="rounded-[var(--round-control)] border px-4 py-3 text-sm"
          style={{
            borderColor: "color-mix(in srgb, var(--danger) 30%, transparent)",
            backgroundColor: "color-mix(in srgb, var(--danger) 8%, transparent)",
            color: "var(--danger)",
          }}
        >
          {error}
        </p>
      )}

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={!file || busy}
          className="frame-focus-ring rounded-[var(--round-control)] px-4 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          style={{
            backgroundColor: "var(--frame-accent)",
            color: "var(--frame-on-accent)",
          }}
        >
          {phase === "compressing"
            ? t("btnCompressing")
            : phase === "uploading"
              ? t("btnUploading")
              : phase === "saving"
                ? t("btnSaving")
                : t("btnUpload")}
        </button>
        <Link
          href="/dashboard"
          className="text-sm text-secondary underline-offset-4 hover:underline"
        >
          {t("cancel")}
        </Link>
      </div>
    </form>
  );
}
