export function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// Parse a "mm:ss" or "h:mm:ss" timecode to seconds (0 on anything unexpected).
export function timecodeToSeconds(ts: string): number {
  const parts = ts.split(":").map((p) => parseInt(p, 10));
  if (parts.some(Number.isNaN)) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] ?? 0;
}

// Format seconds back to a "m:ss" clock.
export function secondsToTimecode(total: number): string {
  const t = Number.isFinite(total) && total > 0 ? total : 0;
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}
