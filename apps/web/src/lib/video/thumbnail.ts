// Capture a representative still from a local video File entirely in the
// browser, so the dashboard can show a real frame of each roll.
//
// The frame is drawn from a same-origin object URL, so the canvas never taints
// (unlike the report player, which reads a cross-origin signed URL and usually
// comes back blank). Returns a WebP/JPEG Blob, or `null` if the browser can't
// decode the file (e.g. some HEVC in desktop Chrome) or the frame is unusable —
// callers fall back to the branded placeholder.

const TARGET_WIDTH = 640; // crisp on a retina card; ~20–40 KB encoded
const SEEK_SECONDS = 1.0; // skip the usual black first frame
const STEP_TIMEOUT_MS = 8000;

export async function capturePoster(file: File): Promise<Blob | null> {
  if (typeof document === "undefined") return null;

  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.crossOrigin = "anonymous";
  video.src = url;

  try {
    await onceOrThrow(video, "loadedmetadata");
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    // ~1s in, but never past the midpoint of a short clip.
    video.currentTime = duration > 0 ? Math.min(SEEK_SECONDS, duration / 2) : 0;
    await onceOrThrow(video, "seeked");

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (!vw || !vh) return null;

    const scale = Math.min(1, TARGET_WIDTH / vw);
    const w = Math.max(1, Math.round(vw * scale));
    const h = Math.max(1, Math.round(vh * scale));

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, w, h);

    // Reject a frame that decoded to a flat fill (decode glitch / truly empty),
    // but keep legitimately dark gym footage, which still has contrast.
    if (isFlat(ctx, w, h)) return null;

    const blob = await toBlob(canvas, "image/webp", 0.8);
    // Safari may ignore webp and hand back PNG; that's fine, it still renders.
    return blob;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
    video.removeAttribute("src");
    video.load();
  }
}

function onceOrThrow(el: HTMLVideoElement, event: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      el.removeEventListener(event, ok);
      el.removeEventListener("error", fail);
      clearTimeout(timer);
    };
    const ok = () => {
      cleanup();
      resolve();
    };
    const fail = () => {
      cleanup();
      reject(new Error(`video ${event} failed`));
    };
    const timer = setTimeout(fail, STEP_TIMEOUT_MS);
    el.addEventListener(event, ok, { once: true });
    el.addEventListener("error", fail, { once: true });
  });
}

function toBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

// True only when the sampled pixels are nearly identical (a flat frame).
function isFlat(ctx: CanvasRenderingContext2D, w: number, h: number): boolean {
  try {
    const { data } = ctx.getImageData(0, 0, w, h);
    let min = 255;
    let max = 0;
    // Sample a sparse grid; luminance range near zero ⇒ flat.
    const step = Math.max(4, Math.floor((w * h) / 400)) * 4;
    for (let i = 0; i < data.length; i += step) {
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      if (lum < min) min = lum;
      if (lum > max) max = lum;
    }
    return max - min < 6;
  } catch {
    return false; // can't inspect — assume usable
  }
}
