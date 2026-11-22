"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { createVideo } from "@/lib/videos/actions";
import { startAnalysis } from "@/lib/jobs/client";
import { uploadToStorage } from "@/lib/storage/upload";
import { capturePoster } from "@/lib/video/thumbnail";
import { compressVideo } from "@/lib/video/compress";
import { cap } from "@frame/core/format";
import {
  ANALYSIS_GOALS,
  BELT_LEVELS,
  BJJ_POSITIONS,
  GI_TYPES,
  type AnalysisGoal,
  type BeltLevel,
  type GiType,
} from "@frame/core/constants";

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

export function UploadForm({ initialBelt }: { initialBelt?: string | null }) {
  const router = useRouter();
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
      setError("Please choose a video file (MP4, MOV, WebM, …).");
      return;
    }
    if (f.size > MAX_INPUT_BYTES) {
      setError(
        `That file is ${(f.size / 1024 / 1024 / 1024).toFixed(1)} GB — too large to handle. Upload a single round rather than a whole session.`,
      );
      return;
    }
    setFile(f);
    if (!title.trim()) setTitle(titleFromName(f.name));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file || busy) return;
    if (!title.trim()) {
      setError("Add a title for this roll.");
      return;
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
      setError("Your session expired. Sign in again.");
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
        setError(
          "We couldn't shrink this video in your browser. Try a shorter round, or use Chrome or Safari.",
        );
        return;
      }
      if (compressed.blob.size > MAX_UPLOAD_BYTES) {
        setPhase("error");
        setError(
          `Even compressed, this round is ${(compressed.blob.size / 1024 / 1024).toFixed(0)} MB — still over ${MAX_UPLOAD_MB} MB. Upload a single shorter round (a few minutes).`,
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
      setError(err instanceof Error ? err.message : "Upload failed.");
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
      setError(result.error);
      return;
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
          <span className="text-sm font-medium text-ink">Add a roll</span>
          <span className="text-sm text-secondary">
            Tap to choose a video, or drag one here
          </span>
          <span className="mt-1 text-xs text-muted">
            MP4, MOV, WebM · large clips are shrunk automatically
          </span>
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
              setProgress(0);
              if (inputRef.current) inputRef.current.value = "";
            }}
            className="shrink-0 text-sm font-medium text-secondary underline-offset-4 hover:underline disabled:opacity-50"
          >
            Replace
          </button>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="title" className="text-sm font-medium text-ink">
          Title
        </label>
        <input
          id="title"
          type="text"
          value={title}
          maxLength={200}
          disabled={busy}
          placeholder="e.g. Tuesday rounds — vs. bigger guy"
          onChange={(e) => {
            setTitle(e.target.value);
            setTitleTouched(true);
          }}
          className={SELECT_CLASS}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="goal" className="text-sm font-medium text-ink">
          Analysis goal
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
              {g.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-3">
        <p className="text-sm font-medium text-ink">
          Optional details{" "}
          <span className="font-normal text-muted">
            — they help focus the review
          </span>
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="flex flex-col gap-1.5 text-sm text-secondary">
            Belt level
            <select
              value={belt}
              disabled={busy}
              onChange={(e) => setBelt(e.target.value as BeltLevel | "")}
              className={SELECT_CLASS}
            >
              <option value="">Not specified</option>
              {BELT_LEVELS.map((b) => (
                <option key={b} value={b}>
                  {cap(b)}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-sm text-secondary">
            Gi / No-gi
            <select
              value={gi}
              disabled={busy}
              onChange={(e) => setGi(e.target.value as GiType | "")}
              className={SELECT_CLASS}
            >
              <option value="">Not specified</option>
              {GI_TYPES.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-sm text-secondary">
            Starting position
            <select
              value={position}
              disabled={busy}
              onChange={(e) => setPosition(e.target.value)}
              className={SELECT_CLASS}
            >
              <option value="">Not specified</option>
              {STARTING_POSITIONS.map((p) => (
                <option key={p} value={p}>
                  {cap(p)}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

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
              ? `Compressing… ${progress}%`
              : `Uploading… ${progress}%`}
          </p>
          {phase === "compressing" && (
            <p className="text-xs text-muted">
              Shrinking a large video so it fits — keep this tab open.
            </p>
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
            ? "Compressing…"
            : phase === "uploading"
              ? "Uploading…"
              : phase === "saving"
                ? "Saving…"
                : "Upload roll"}
        </button>
        <Link
          href="/dashboard"
          className="text-sm text-secondary underline-offset-4 hover:underline"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
