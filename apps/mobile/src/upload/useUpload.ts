// The upload flow's state + logic, kept out of the view so the live screen and
// the dev preview render the exact same <UploadView>. Walks: pick → validate →
// upload to Storage (with progress) → create the videos row → trigger analysis
// (a clear seam that isn't wired from mobile yet — see src/lib/analysis.ts).
import { useCallback, useMemo, useState } from "react";

import {
  ANALYSIS_GOALS,
  type AnalysisGoal,
  type BeltLevel,
  type GiType,
} from "@frame/core/constants";
import { titleFromName, videoExtOf } from "@frame/core/video";

import { useAuth } from "@/auth/AuthProvider";
import { useBelt } from "@/theme/ThemeProvider";
import { env } from "@/env";
import { supabase } from "@/lib/supabase";
import { uuidv4 } from "@/lib/uuid";
import { uploadToStorage } from "@/lib/storageUpload";
import { startAnalysis } from "@/lib/analysis";
import { createRoll } from "./createRoll";
import {
  pickVideoFromFiles,
  pickVideoFromPhotos,
  validatePicked,
  type PickedVideo,
} from "./pick";

export type UploadPhase = "idle" | "uploading" | "saving" | "done" | "error";

const STORAGE_BUCKET = "rolls";

export type UseUpload = ReturnType<typeof useUpload>;

export function useUpload() {
  const { session } = useAuth();
  const { belt: profileBelt } = useBelt();

  const [picked, setPicked] = useState<PickedVideo | null>(null);
  const [title, setTitle] = useState("");
  // Whether the user authored the title, or it's still the filename prefill.
  const [titleTouched, setTitleTouched] = useState(false);
  const [goal, setGoal] = useState<AnalysisGoal>(ANALYSIS_GOALS[0].value);
  // Default the belt to the signed-in profile's belt (mirrors the web passing
  // `initialBelt`); "unset" means no belt known yet, so leave it blank.
  const [belt, setBelt] = useState<BeltLevel | "">(
    profileBelt === "unset" ? "" : profileBelt,
  );
  const [gi, setGi] = useState<GiType | "">("");
  const [position, setPosition] = useState("");

  const [phase, setPhase] = useState<UploadPhase>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  // Set when the roll uploaded but analysis couldn't be started from the app.
  const [analysisNote, setAnalysisNote] = useState<string | null>(null);

  const busy = phase === "uploading" || phase === "saving";

  // Accept a picked file: validate (video + size cap) and prefill the title. This
  // is the single entry the real pickers AND the dev preview's synthetic cases
  // flow through, so validation behaves identically everywhere.
  const acceptPicked = useCallback(
    (video: PickedVideo) => {
      setError(null);
      const check = validatePicked(video, env.maxUploadMb);
      if (!check.ok) {
        setError(check.message);
        return;
      }
      setPicked(video);
      if (!titleTouched && !title.trim()) {
        setTitle(titleFromName(video.name));
      }
    },
    [title, titleTouched],
  );

  const pickFromPhotos = useCallback(async () => {
    setError(null);
    const outcome = await pickVideoFromPhotos();
    if (outcome.status === "denied") {
      setError(
        "MatReplay needs access to your photos to pick a roll. Enable it in Settings, then try again.",
      );
      return;
    }
    if (outcome.status === "canceled") return;
    acceptPicked(outcome.video);
  }, [acceptPicked]);

  const pickFromFiles = useCallback(async () => {
    setError(null);
    const outcome = await pickVideoFromFiles();
    if (outcome.status !== "picked") return;
    acceptPicked(outcome.video);
  }, [acceptPicked]);

  const clearPick = useCallback(() => {
    setPicked(null);
    setProgress(0);
    setError(null);
  }, []);

  const onChangeTitle = useCallback((next: string) => {
    setTitle(next);
    setTitleTouched(true);
  }, []);

  const submit = useCallback(async () => {
    if (!picked || busy) return;
    if (!title.trim()) {
      setError("Add a title for this roll.");
      return;
    }
    // No session means Supabase isn't connected / the user isn't signed in — the
    // honest boundary. Real upload needs EXPO_PUBLIC_SUPABASE_* and a signed-in
    // user; without them the app never gets here (it sits on the login screen).
    if (!session) {
      setError(
        "Sign in to upload a roll. The app needs EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY set (apps/mobile/.env.local) and a signed-in account.",
      );
      return;
    }

    setError(null);
    setAnalysisNote(null);

    const videoId = uuidv4();
    const ext = videoExtOf({ name: picked.name, mimeType: picked.mimeType });
    const storagePath = `${session.user.id}/${videoId}.${ext}`;

    setPhase("uploading");
    setProgress(0);
    try {
      await uploadToStorage({
        bucket: STORAGE_BUCKET,
        path: storagePath,
        uri: picked.uri,
        contentType: picked.mimeType || "application/octet-stream",
        accessToken: session.access_token,
        onProgress: (p) => setProgress(p.percent),
      });
    } catch (err) {
      setPhase("error");
      setError(err instanceof Error ? err.message : "Upload failed. Try again.");
      return;
    }

    setPhase("saving");
    const result = await createRoll({
      videoId,
      title: title.trim(),
      ext,
      fileSize: picked.size && picked.size > 0 ? picked.size : null,
      mimeType: picked.mimeType || null,
      beltLevel: belt || null,
      giType: gi || null,
      startingPosition: position || null,
      analysisGoal: goal,
    });

    if (!result.ok) {
      // The file uploaded but the row failed — remove the orphaned object.
      await supabase.storage
        .from(STORAGE_BUCKET)
        .remove([storagePath])
        .catch(() => undefined);
      setPhase("error");
      setError(
        result.reason === "session"
          ? "Your session expired. Sign in again and retry."
          : "Couldn't save the roll. Try again.",
      );
      return;
    }

    // Trigger analysis — currently a no-op seam (the web /api/analyze route is
    // SSR-cookie auth; mobile can't call it without a web-side bearer-auth
    // change). The roll still lands in the library as "Uploaded".
    const started = await startAnalysis(result.videoId, session.access_token);
    if (!started.ok) setAnalysisNote(started.message);

    setPhase("done");
  }, [picked, busy, title, session, belt, gi, position, goal]);

  return useMemo(
    () => ({
      // state
      picked,
      title,
      goal,
      belt,
      gi,
      position,
      phase,
      progress,
      error,
      analysisNote,
      busy,
      maxUploadMb: env.maxUploadMb,
      // actions
      pickFromPhotos,
      pickFromFiles,
      acceptPicked,
      clearPick,
      setTitle: onChangeTitle,
      setGoal,
      setBelt,
      setGi,
      setPosition,
      submit,
    }),
    [
      picked,
      title,
      goal,
      belt,
      gi,
      position,
      phase,
      progress,
      error,
      analysisNote,
      busy,
      pickFromPhotos,
      pickFromFiles,
      acceptPicked,
      clearPick,
      onChangeTitle,
      submit,
    ],
  );
}
