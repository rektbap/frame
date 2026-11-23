// Pure coordinate math for the athlete-identification frame selector. Maps a tap
// on a letterboxed (object-fit: contain) <video> to normalized INTRINSIC video
// coordinates, and back. No DOM types so it stays unit-testable: the caller reads
// the element rect + the video's intrinsic videoWidth/videoHeight + the click
// offset within the rect and passes plain numbers.
//
// Normalized coords (0..1 in intrinsic space) are CSS-size-independent, so the
// same selection maps correctly at 320 / 390 / 768 / 1280px and on any device.

export interface NormalizedPoint {
  x: number; // 0..1, intrinsic video space
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface ContentBox {
  offX: number; // left of the displayed image within the element
  offY: number; // top of the displayed image within the element
  dispW: number; // displayed image width (< element width when pillarboxed)
  dispH: number; // displayed image height (< element height when letterboxed)
}

const clamp01 = (n: number): number => (n < 0 ? 0 : n > 1 ? 1 : n);

// The content box of a contain-fitted video inside its element (letterbox-aware),
// or null if any dimension is non-positive / non-finite.
export function containedContentBox(
  rect: Size,
  videoW: number,
  videoH: number,
): ContentBox | null {
  if (
    !(videoW > 0) ||
    !(videoH > 0) ||
    !(rect.width > 0) ||
    !(rect.height > 0)
  ) {
    return null;
  }
  const scale = Math.min(rect.width / videoW, rect.height / videoH);
  const dispW = videoW * scale;
  const dispH = videoH * scale;
  return {
    offX: (rect.width - dispW) / 2,
    offY: (rect.height - dispH) / 2,
    dispW,
    dispH,
  };
}

// Map a click at (clickX, clickY) within the element to normalized intrinsic
// coords, or null if the tap landed on the letterbox bars (not on the image) —
// the spec requires rejecting letterbox taps so the anchor is always a real pixel.
export function normalizeTap(
  rect: Size,
  videoW: number,
  videoH: number,
  clickX: number,
  clickY: number,
): NormalizedPoint | null {
  const box = containedContentBox(rect, videoW, videoH);
  if (!box) return null;
  const { offX, offY, dispW, dispH } = box;
  if (
    clickX < offX ||
    clickX > offX + dispW ||
    clickY < offY ||
    clickY > offY + dispH
  ) {
    return null;
  }
  return {
    x: clamp01((clickX - offX) / dispW),
    y: clamp01((clickY - offY) / dispH),
  };
}

// Inverse: normalized intrinsic coords → pixel position within the element, for
// placing the marker overlay so the ring sits on the pixel regardless of letterbox.
export function normToOverlay(
  point: NormalizedPoint,
  rect: Size,
  videoW: number,
  videoH: number,
): { left: number; top: number } | null {
  const box = containedContentBox(rect, videoW, videoH);
  if (!box) return null;
  return {
    left: box.offX + clamp01(point.x) * box.dispW,
    top: box.offY + clamp01(point.y) * box.dispH,
  };
}

// Inverse for canvas capture at intrinsic resolution (where the ring is drawn
// before exporting the marked reference still).
export function normToIntrinsic(
  point: NormalizedPoint,
  videoW: number,
  videoH: number,
): { x: number; y: number } {
  return { x: clamp01(point.x) * videoW, y: clamp01(point.y) * videoH };
}

// Format seconds as m:ss for the "Selected at 0:12" caption.
export function formatAnchorTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, "0")}`;
}
