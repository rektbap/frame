"use client";

import { secondsToTimecode } from "@frame/core/format";
import { tagLabel } from "@frame/core/taxonomy/tags";
import type { RollTagLite } from "@frame/core/types";
import { TagCategoryIcon } from "@/components/tags/TagIcons";

// Full tag index for a roll: every reliable distinct tag, grouped by category.
// A tag with an evidence timecode seeks the existing player (via the same
// window "frame:seek" event SeekTimecode uses — no player changes). Tags
// describe the whole video and are separate from the 3 coaching insights.

const CONF_RANK: Record<string, number> = { high: 3, medium: 2, low: 1 };

// Seekable tags first (most useful), then more reliable, then alphabetical.
function sortGroup(tags: RollTagLite[]): RollTagLite[] {
  return [...tags].sort((a, b) => {
    const e =
      (b.evidence_seconds != null ? 1 : 0) -
      (a.evidence_seconds != null ? 1 : 0);
    if (e) return e;
    const c = (CONF_RANK[b.confidence] ?? 0) - (CONF_RANK[a.confidence] ?? 0);
    if (c) return c;
    return tagLabel(a.slug).localeCompare(tagLabel(b.slug));
  });
}

function DetailTag({ tag }: { tag: RollTagLite }) {
  const label = tagLabel(tag.slug);
  if (tag.evidence_seconds != null) {
    const seconds = tag.evidence_seconds;
    const tc = secondsToTimecode(seconds);
    return (
      <button
        type="button"
        title={`Seek the player to ${tc}`}
        onClick={() =>
          window.dispatchEvent(
            new CustomEvent("frame:seek", { detail: seconds }),
          )
        }
        className="frame-focus-ring inline-flex min-h-[36px] items-center gap-1.5 rounded-[var(--round-chip)] border border-line bg-surface-sunken px-3 py-1.5 text-sm text-secondary transition-colors hover:border-line-strong hover:text-ink"
      >
        {label}
        <span className="text-xs text-muted">{tc} ↗</span>
      </button>
    );
  }
  return (
    <span className="inline-flex min-h-[36px] items-center rounded-[var(--round-chip)] border border-line bg-surface-sunken px-3 py-1.5 text-sm text-secondary">
      {label}
    </span>
  );
}

function TagGroup({
  label,
  category,
  tags,
}: {
  label: string;
  category: "position" | "technique";
  tags: RollTagLite[];
}) {
  if (tags.length === 0) return null;
  return (
    <div className="mt-6 first:mt-0">
      <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-muted">
        <TagCategoryIcon
          category={category}
          className="h-3.5 w-3.5"
          aria-hidden="true"
        />
        {label}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {sortGroup(tags).map((t) => (
          <DetailTag key={`${t.category}:${t.slug}`} tag={t} />
        ))}
      </div>
    </div>
  );
}

export function DetectedTags({ tags }: { tags: RollTagLite[] }) {
  const positions = tags.filter((t) => t.category === "position");
  const techniques = tags.filter((t) => t.category === "technique");
  const total = positions.length + techniques.length;

  return (
    <section className="mt-10 rounded-[var(--round-large)] border border-line bg-surface-raised p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Video index
          </p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-ink">
            Detected in this roll
          </h2>
        </div>
        {total > 0 && (
          <p className="text-xs text-muted">
            {total} tag{total === 1 ? "" : "s"} found across the full video
          </p>
        )}
      </div>

      <div className="mt-5 border-t border-line pt-5">
        {total === 0 ? (
          <p className="text-sm text-secondary">
            No positions or techniques could be identified reliably from this
            recording.
          </p>
        ) : (
          <>
            <TagGroup label="Positions" category="position" tags={positions} />
            <TagGroup
              label="Techniques"
              category="technique"
              tags={techniques}
            />
            <p className="mt-6 text-xs leading-relaxed text-muted">
              AI-detected from this video. Tags may be incomplete or incorrect.
              Timestamps link to observed moments when available.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
