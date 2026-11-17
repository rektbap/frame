import { timecodeToSeconds } from "@/lib/format";

// Static round timeline for stage 1: the 3 key moments positioned by timecode.
// Stage 2 makes this interactive (synced to the player, tap a marker to seek).
export function MomentTimeline({
  moments,
}: {
  moments: { ordinal: number; timestamp: string }[];
}) {
  if (moments.length === 0) return null;

  const times = moments.map((m) => timecodeToSeconds(m.timestamp));
  const last = Math.max(...times, 1);
  const scale = last * 1.12; // a little headroom at the end

  return (
    <div className="mt-4">
      <div className="relative h-1.5 w-full rounded-[var(--round-chip)] bg-surface-sunken">
        {moments.map((moment, i) => (
          <span
            key={moment.ordinal}
            className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface"
            style={{
              left: `${(times[i] / scale) * 100}%`,
              backgroundColor: "var(--signal)",
            }}
          />
        ))}
      </div>
      <div className="mt-1.5 flex justify-between font-mono text-xs text-muted">
        <span>00:00</span>
        <span>{moments[moments.length - 1].timestamp}</span>
      </div>
    </div>
  );
}
