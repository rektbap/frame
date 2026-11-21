// Browser-only: shrink a large roll before upload. BJJ analysis runs Gemini at
// low media resolution, so a downscaled, audio-free clip keeps everything the
// model actually uses — while turning a 400 MB phone video into ~15–45 MB that
// fits the 50 MB Storage bucket, uploads fast, and analyzes well within budget.
//
// Uses only native browser APIs: a <video> element decoded progressively → a
// downscaled <canvas> → MediaRecorder. No heavy wasm dependency, and the input
// is never held in memory all at once (it streams through the decoder), so even
// a 1 GB source works on a phone. Capture runs at real-time playback speed to
// keep the roll's timeline — and therefore the review's timestamps — intact.
//
// Returns null when the browser can't do it (old Safari, unsupported codecs, a
// file it can't decode); the caller falls back to uploading the original.

const TARGET_MAX_DIM = 854; // longest side ≈ 480p
const TARGET_FPS = 24;
const TARGET_VIDEO_BPS = 1_200_000; // ~1.2 Mbps → ~9 MB/min

export type CompressResult = {
  blob: Blob;
  mimeType: string; // "video/webm" | "video/mp4"
  ext: string; // "webm" | "mp4"
  width: number;
  height: number;
};

// requestVideoFrameCallback isn't in every TS DOM lib yet; treat it as optional.
type VideoWithRVFC = HTMLVideoElement & {
  requestVideoFrameCallback?: (cb: () => void) => number;
  cancelVideoFrameCallback?: (handle: number) => void;
};

export async function compressVideo(
  file: File,
  opts: { onProgress?: (percent: number) => void } = {},
): Promise<CompressResult | null> {
  if (typeof document === "undefined") return null;
  const recordMime = pickRecordMimeType();
  const canCapture =
    typeof HTMLCanvasElement !== "undefined" &&
    typeof HTMLCanvasElement.prototype.captureStream === "function";
  if (!recordMime || !canCapture) return null;

  const url = URL.createObjectURL(file);
  const video = document.createElement("video") as VideoWithRVFC;
  video.muted = true;
  video.volume = 0;
  video.playsInline = true;
  video.preload = "auto";
  video.src = url;

  try {
    await onceOrThrow(video, "loadedmetadata", 15000);
  } catch {
    cleanup(video, url);
    return null;
  }

  const vw = video.videoWidth;
  const vh = video.videoHeight;
  const duration = Number.isFinite(video.duration) ? video.duration : 0;
  if (!vw || !vh) {
    cleanup(video, url);
    return null;
  }

  const { w, h } = targetDims(vw, vh);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    cleanup(video, url);
    return null;
  }

  const stream = canvas.captureStream(TARGET_FPS);
  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream, {
      mimeType: recordMime,
      videoBitsPerSecond: TARGET_VIDEO_BPS,
    });
  } catch {
    stream.getTracks().forEach((t) => t.stop());
    cleanup(video, url);
    return null;
  }

  const { mimeType, ext } = baseTypeOf(recordMime);

  return new Promise<CompressResult | null>((resolve) => {
    const chunks: Blob[] = [];
    let settled = false;
    let rvfcHandle = 0;
    let interval: ReturnType<typeof setInterval> | undefined;

    const stopDrawing = () => {
      if (rvfcHandle && video.cancelVideoFrameCallback) {
        video.cancelVideoFrameCallback(rvfcHandle);
      }
      if (interval) clearInterval(interval);
    };

    const finish = (result: CompressResult | null) => {
      if (settled) return;
      settled = true;
      stopDrawing();
      clearTimeout(safety);
      try {
        if (recorder.state !== "inactive") recorder.stop();
      } catch {
        /* ignore */
      }
      stream.getTracks().forEach((t) => t.stop());
      cleanup(video, url);
      resolve(result);
    };

    // Give up if the clip never ends (corrupt stream, stalled decode).
    const safety = setTimeout(
      () => finish(null),
      Math.max(30000, duration * 1500 + 30000),
    );

    const draw = () => {
      try {
        ctx.drawImage(video, 0, 0, w, h);
      } catch {
        /* transient decode gap — keep going */
      }
      if (opts.onProgress && duration > 0) {
        const pct = Math.round((video.currentTime / duration) * 100);
        opts.onProgress(Math.min(99, Math.max(0, pct)));
      }
    };

    const loopRVFC = () => {
      if (settled) return;
      draw();
      if (video.requestVideoFrameCallback) {
        rvfcHandle = video.requestVideoFrameCallback(loopRVFC);
      }
    };

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };
    recorder.onerror = () => finish(null);
    recorder.onstop = () => {
      if (settled) return; // we were stopped as part of finish(null)
      const blob = new Blob(chunks, { type: mimeType });
      if (opts.onProgress) opts.onProgress(100);
      finish(blob.size > 0 ? { blob, mimeType, ext, width: w, height: h } : null);
    };

    video.onended = () => {
      stopDrawing();
      try {
        if (recorder.state !== "inactive") recorder.stop();
      } catch {
        finish(null);
      }
    };
    video.onerror = () => finish(null);

    try {
      recorder.start(1000);
    } catch {
      finish(null);
      return;
    }

    void video
      .play()
      .then(() => {
        if (video.requestVideoFrameCallback) {
          rvfcHandle = video.requestVideoFrameCallback(loopRVFC);
        } else {
          interval = setInterval(draw, Math.round(1000 / TARGET_FPS));
        }
      })
      .catch(() => finish(null));
  });
}

// Downscale so the longest side ≈ TARGET_MAX_DIM, never upscaling, keeping both
// dimensions even (some encoders reject odd dimensions).
function targetDims(vw: number, vh: number): { w: number; h: number } {
  const scale = Math.min(1, TARGET_MAX_DIM / Math.max(vw, vh));
  const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);
  return { w: even(vw * scale), h: even(vh * scale) };
}

// Prefer VP9/VP8 WebM (Chrome, Android); fall back to MP4/H.264 (Safari).
function pickRecordMimeType(): string | null {
  if (typeof MediaRecorder === "undefined") return null;
  const candidates = [
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
    "video/mp4;codecs=h264",
    "video/mp4",
  ];
  return candidates.find((c) => MediaRecorder.isTypeSupported(c)) ?? null;
}

function baseTypeOf(mime: string): { mimeType: string; ext: string } {
  return mime.startsWith("video/mp4")
    ? { mimeType: "video/mp4", ext: "mp4" }
    : { mimeType: "video/webm", ext: "webm" };
}

function onceOrThrow(
  el: HTMLVideoElement,
  event: string,
  timeoutMs: number,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const done = () => {
      el.removeEventListener(event, ok);
      el.removeEventListener("error", fail);
      clearTimeout(timer);
    };
    const ok = () => {
      done();
      resolve();
    };
    const fail = () => {
      done();
      reject(new Error(`video ${event} failed`));
    };
    const timer = setTimeout(fail, timeoutMs);
    el.addEventListener(event, ok, { once: true });
    el.addEventListener("error", fail, { once: true });
  });
}

function cleanup(video: HTMLVideoElement, url: string) {
  try {
    video.pause();
  } catch {
    /* ignore */
  }
  video.removeAttribute("src");
  try {
    video.load();
  } catch {
    /* ignore */
  }
  URL.revokeObjectURL(url);
}
