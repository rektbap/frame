import { useTranslations } from "next-intl";
import type { EffectiveTagLite } from "@frame/core/types";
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
  const t = useTranslations("tags");
  const name = t("overflow", { count });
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

// A roll card's tag row: up to 3 ranked chips at desktop (lg+), 2 below, plus a
// neutral +N. The 3rd chip and the two overflow counts are toggled purely with
// CSS at the lg breakpoint (no JS / no layout flash). Keeping tablet to 2 chips
// stops a long third label from squeezing the title column on compact rows.
export function CardTagRow({ tags }: { tags: EffectiveTagLite[] }) {
  const total = tags.length;
  if (total === 0) return null;
  return (
    <div className="flex items-center gap-1.5 overflow-hidden">
      {tags.slice(0, 3).map((t, i) => (
        <TagChip
          key={`${t.category}:${t.key}`}
          category={t.category}
          label={t.label}
          className={i === 2 ? "hidden lg:inline-flex" : "inline-flex"}
        />
      ))}
      {total > 2 && (
        <TagOverflow count={total - 2} className="inline-flex lg:hidden" />
      )}
      {total > 3 && (
        <TagOverflow count={total - 3} className="hidden lg:inline-flex" />
      )}
    </div>
  );
}
