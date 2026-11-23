// Capture the currently-displayed frame of a <video> and draw a high-contrast
// ring around the selected grappler, for the athlete-identification anchor.
//
// Mirrors capturePoster's canvas approach, but reads the LIVE element the user is
// scrubbing (already paused at the chosen moment) and marks the normalized tap
// point at INTRINSIC resolution. Same-origin object URLs (the local upload file)
// never taint the canvas; a cross-origin signed URL (the detail-page edit) can,
// in which case toBlob throws and we return null — the caller falls back to the
// text anchor rather than pretending a marked frame exists.

import type { NormalizedPoint } from "@frame/core/athlete/geometry";
import { normToIntrinsic } from "@frame/core/athlete/geometry";

const MAX_WIDTH = 1280; // plenty for a visual cue; keeps the private upload small

export async function captureMarkedFrame(
  video: HTMLVideoElement,
  point: NormalizedPoint,
): Promise<Blob | null> {
  if (typeof document === "undefined") return null;
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return null;

  const scale = Math.min(1, MAX_WIDTH / vw);
  const w = Math.max(1, Math.round(vw * scale));
  const h = Math.max(1, Math.round(vh * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  try {
    ctx.drawImage(video, 0, 0, w, h);
    // normToIntrinsic clamps + scales the normalized point to this canvas size.
    const { x, y } = normToIntrinsic(point, w, h);
    drawRing(ctx, x, y, Math.min(w, h));
    return await toBlob(canvas, "image/webp", 0.85);
  } catch {
    // Tainted canvas (cross-origin) or decode glitch — no marked still.
    return null;
  }
}

// A bright ring with a dark halo so it reads on blue/yellow mats and white/black
// uniforms alike. Not an animated tracker — a single static starting cue.
function drawRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  minDim: number,
): void {
  const r = Math.max(14, minDim * 0.06);
  ctx.save();
  // Dark halo.
  ctx.lineWidth = Math.max(5, r * 0.38);
  ctx.strokeStyle = "rgba(6, 10, 18, 0.72)";
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  // Bright ring.
  ctx.lineWidth = Math.max(3, r * 0.2);
  ctx.strokeStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  // Centre dot.
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(2, r * 0.14), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function toBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}
