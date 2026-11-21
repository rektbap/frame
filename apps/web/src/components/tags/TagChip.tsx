import { tagLabel } from "@frame/core/taxonomy/tags";
import type { RollTagLite } from "@frame/core/types";
import { TagCategoryIcon } from "@/components/tags/TagIcons";

// Neutral pill: raised surface, line border, category SHAPE icon (not hue).
// `className` carries the display utility so responsive show/hide never fights a
// hardcoded `inline-flex`.
const CHIP_BASE =
  "items-center gap-1.5 rounded-[var(--round-chip)] border border-line bg-surface-sunken px-2.5 py-1 text-xs text-secondary";

export function TagChip({
  category,
  label,
  title,
  className = "inline-flex",
}: {
  category: "position" | "technique";
  label: string;
  title?: string;
  className?: string;
}) {
  return (
    <span className={`${className} ${CHIP_BASE}`} title={title}>
      <TagCategoryIcon
        category={category}
        className="h-3 w-3 shrink-0 text-muted"
        aria-hidden="true"
      />
      <span className="truncate">{label}</span>
    </span>
  );
}

// "+N" overflow pill — transparent, muted; its accessible name is explicit.
export function TagOverflow({
  count,
  className = "inline-flex",
}: {
  count: number;
  className?: string;
}) {
  const name = `${count} more detected tag${count === 1 ? "" : "s"}`;
  return (
    <span
      aria-label={name}
      title={name}
      className={`${className} items-center rounded-[var(--round-chip)] border border-line bg-transparent px-2.5 py-1 text-xs text-muted`}
    >
      +{count}
    </span>
  );
}

// A roll card's tag row: up to 3 ranked chips on desktop, 2 on mobile, plus a
// neutral +N. The 3rd chip and the two overflow counts are toggled purely with
// CSS at the sm breakpoint (no JS / no layout flash).
export function CardTagRow({ tags }: { tags: RollTagLite[] }) {
  const total = tags.length;
  if (total === 0) return null;
  return (
    <div className="flex items-center gap-1.5 overflow-hidden">
      {tags.slice(0, 3).map((t, i) => (
        <TagChip
          key={`${t.category}:${t.slug}`}
          category={t.category}
          label={tagLabel(t.slug)}
          className={i === 2 ? "hidden sm:inline-flex" : "inline-flex"}
        />
      ))}
      {total > 2 && (
        <TagOverflow count={total - 2} className="inline-flex sm:hidden" />
      )}
      {total > 3 && (
        <TagOverflow count={total - 3} className="hidden sm:inline-flex" />
      )}
    </div>
  );
}
