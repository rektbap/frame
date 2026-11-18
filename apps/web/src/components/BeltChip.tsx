import { cap } from "@frame/core/format";

const BELT_COLORS: Record<string, string> = {
  white: "var(--belt-white)",
  blue: "var(--belt-blue)",
  purple: "var(--belt-purple)",
  brown: "var(--belt-brown)",
  black: "var(--belt-black)",
};

export function BeltChip({ belt }: { belt: string }) {
  const color = BELT_COLORS[belt] ?? "var(--muted)";
  return (
    <span className="inline-flex items-center gap-2 rounded-[var(--round-chip)] border border-line px-2.5 py-1 text-sm text-secondary">
      <span
        className="h-2.5 w-2.5 rounded-full border border-line-strong"
        style={{ backgroundColor: color }}
      />
      {cap(belt)} belt
    </span>
  );
}
