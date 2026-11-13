"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { createVideo } from "@/lib/videos/actions";
import { startAnalysis } from "@/lib/jobs/client";
import { uploadToStorage } from "@/lib/storage/upload";
import {
  ANALYSIS_GOALS,
  BELT_LEVELS,
  BJJ_POSITIONS,
  GI_TYPES,
  type AnalysisGoal,
  type BeltLevel,
  type GiType,
} from "@/lib/constants";

const MAX_MB = Number(process.env.NEXT_PUBLIC_MAX_UPLOAD_MB ?? "50");
const MAX_BYTES = MAX_MB * 1024 * 1024;

// "scramble" and "reset / unclear" aren't meaningful starting positions.
const STARTING_POSITIONS = BJJ_POSITIONS.filter(
  (p) => p !== "scramble" && p !== "reset / unclear",
);

type Phase = "idle" | "uploading" | "saving" | "error";

const SELECT_CLASS =
  "rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm focus:border-zinc-500 focus:outline-none dark:border-zinc-700";

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function extOf(file: File): string {
  const fromName = file.name.split(".").pop();
  if (fromName && /^[a-z0-9]+$/i.test(fromName)) return fromName.toLowerCase();
  const sub = file.type.split("/")[1];
  if (sub === "quicktime") return "mov";
  if (sub) return sub.replace(/[^a-z0-9]/gi, "").toLowerCase() || "mp4";
  return "mp4";
}

function titleFromName(name: string): string {
  const dot = name.lastIndexOf(".");
  return (dot > 0 ? name.slice(0, dot) : name).slice(0, 200);
}

export function UploadForm() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [goal, setGoal] = useState<AnalysisGoal>(ANALYSIS_GOALS[0].value);
  const [belt, setBelt] = useState<BeltLevel | "">("");
  const [gi, setGi] = useState<GiType | "">("");
  const [position, setPosition] = useState("");

  const [dragging, setDragging] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const busy = phase === "uploading" || phase === "saving";

  function pickFile(f: File | undefined | null) {
    setError(null);
    if (!f) return;
    if (!f.type.startsWith("video/")) {
      setError("Please choose a video file (MP4, MOV, WebM, …).");
      return;
    }
    if (f.size > MAX_BYTES) {
      setError(
        `That file is ${(f.size / 1024 / 1024).toFixed(0)} MB. The limit is ${MAX_MB} MB — upload a shorter or compressed clip.`,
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
    const ext = extOf(file);
    const path = `${user.id}/${videoId}.${ext}`;

    setPhase("uploading");
    setProgress(0);
    try {
      await uploadToStorage({
        bucket: "rolls",
        path,
        file,
        accessToken: session.access_token,
        onProgress: (p) => setProgress(p.percent),
      });
    } catch (err) {
      setPhase("error");
      setError(err instanceof Error ? err.message : "Upload failed.");
      return;
    }

    setPhase("saving");
    const result = await createVideo({
      videoId,
      title: title.trim(),
      ext,
      fileSize: file.size,
      mimeType: file.type || null,
      beltLevel: belt || null,
      giType: gi || null,
      startingPosition: position || null,
      analysisGoal: goal,
    });

    if (result.error) {
      // The file uploaded but the row failed — remove the orphaned object.
      await supabase.storage.from("rolls").remove([path]);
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
          className={`flex w-full flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed px-6 py-12 text-center transition-colors ${
            dragging
              ? "border-zinc-500 bg-zinc-50 dark:bg-zinc-900"
              : "border-zinc-300 hover:border-zinc-400 dark:border-zinc-700"
          }`}
        >
          <span className="text-sm font-medium">
            Drag and drop your roll here
          </span>
          <span className="text-sm text-zinc-500">or click to choose a file</span>
          <span className="mt-1 text-xs text-zinc-400">
            MP4, MOV, WebM · up to {MAX_MB} MB
          </span>
        </button>
      ) : (
        <div className="flex items-center justify-between gap-4 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{file.name}</p>
            <p className="mt-0.5 text-xs text-zinc-500">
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
            className="shrink-0 text-sm font-medium text-zinc-500 underline-offset-4 hover:underline disabled:opacity-50"
          >
            Replace
          </button>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="title" className="text-sm font-medium">
          Title
        </label>
        <input
          id="title"
          type="text"
          value={title}
          maxLength={200}
          disabled={busy}
          placeholder="e.g. Tuesday rounds — vs. bigger guy"
          onChange={(e) => setTitle(e.target.value)}
          className={SELECT_CLASS}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="goal" className="text-sm font-medium">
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
        <p className="text-sm font-medium">
          Optional details{" "}
          <span className="font-normal text-zinc-500">
            — they help focus the review
          </span>
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="flex flex-col gap-1.5 text-sm text-zinc-600 dark:text-zinc-400">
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

          <label className="flex flex-col gap-1.5 text-sm text-zinc-600 dark:text-zinc-400">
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

          <label className="flex flex-col gap-1.5 text-sm text-zinc-600 dark:text-zinc-400">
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

      {phase === "uploading" && (
        <div className="flex flex-col gap-1.5">
          <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <div
              className="h-full bg-zinc-900 transition-all dark:bg-zinc-100"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs text-zinc-500">Uploading… {progress}%</p>
        </div>
      )}

      {error && (
        <p className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
          {error}
        </p>
      )}

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={!file || busy}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-50 transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {phase === "uploading"
            ? "Uploading…"
            : phase === "saving"
              ? "Saving…"
              : "Upload roll"}
        </button>
        <Link
          href="/dashboard"
          className="text-sm text-zinc-500 underline-offset-4 hover:underline"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
