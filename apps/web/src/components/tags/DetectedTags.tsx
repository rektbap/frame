"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { secondsToTimecode } from "@frame/core/format";
import type { EffectiveTagLite } from "@frame/core/types";
import { TagCategoryIcon } from "@/components/tags/TagIcons";
import {
  TagManagerDialog,
  type EditorAiTag,
  type EditorOverride,
} from "@/components/tags/TagManagerDialog";
import { FeedbackToast } from "@/components/FeedbackToast";

// Full tag index for a roll: every reliable distinct tag, grouped by category.
// A tag with an evidence timecode seeks the existing player (via the same
// window "frame:seek" event SeekTimecode uses — no player changes). Tags
// describe the whole video and are separate from the 3 coaching insights.

// Seekable tags first (most useful), then alphabetical by label.
function sortGroup(tags: EffectiveTagLite[]): EffectiveTagLite[] {
  return [...tags].sort((a, b) => {
    const e =
      (b.evidence_seconds != null ? 1 : 0) -
      (a.evidence_seconds != null ? 1 : 0);
    if (e) return e;
    return a.label.localeCompare(b.label);
  });
}

function DetailTag({ tag }: { tag: EffectiveTagLite }) {
  const t = useTranslations("tags");
  const label = tag.label;
  if (tag.evidence_seconds != null) {
    const seconds = tag.evidence_seconds;
    const tc = secondsToTimecode(seconds);
    return (
      <button
        type="button"
        title={t("seekTo", { time: tc })}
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
  tags: EffectiveTagLite[];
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
          <DetailTag key={`${t.category}:${t.key}`} tag={t} />
        ))}
      </div>
    </div>
  );
}

export function DetectedTags({
  tags,
  editable = false,
  videoId,
  aiTags = [],
  overrides = [],
}: {
  tags: EffectiveTagLite[];
  editable?: boolean;
  videoId?: string;
  aiTags?: EditorAiTag[];
  overrides?: EditorOverride[];
}) {
  const t = useTranslations("tags");
  const positions = tags.filter((tag) => tag.category === "position");
  const techniques = tags.filter((tag) => tag.category === "technique");
  const total = positions.length + techniques.length;

  const [editing, setEditing] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    tone: "neutral" | "error";
  } | null>(null);

  const canEdit = editable && !!videoId;

  return (
    <section className="mt-10 rounded-[var(--round-large)] border border-line bg-surface-raised p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            {t("videoIndex")}
          </p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-ink">
            {t("detectedTitle")}
          </h2>
        </div>
        <div className="flex items-center gap-3">
          {total > 0 && (
            <p className="text-xs text-muted">
              {t("countAcross", { count: total })}
            </p>
          )}
          {canEdit && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="frame-focus-ring inline-flex min-h-[36px] items-center gap-1.5 rounded-[var(--round-control)] border border-line-strong px-3 text-sm font-medium text-secondary transition-colors hover:text-ink"
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M4 20h4L18.5 9.5a2 2 0 0 0-2.83-2.83L5 17.5V20z"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
              </svg>
              {t("editTags")}
            </button>
          )}
        </div>
      </div>

      <div className="mt-5 border-t border-line pt-5">
        {total === 0 ? (
          <p className="text-sm text-secondary">
            {canEdit ? t("noneTaggedAdd") : t("noneTagged")}
          </p>
        ) : (
          <>
            <TagGroup
              label={t("positions")}
              category="position"
              tags={positions}
            />
            <TagGroup
              label={t("techniques")}
              category="technique"
              tags={techniques}
            />
            <p className="mt-6 text-xs leading-relaxed text-muted">
              {t("detectedNote")}
            </p>
          </>
        )}
      </div>

      {canEdit && editing && (
        <TagManagerDialog
          videoId={videoId!}
          aiTags={aiTags}
          overrides={overrides}
          onClose={() => setEditing(false)}
          onSaved={(message, tone = "neutral") => setToast({ message, tone })}
        />
      )}
      {toast && (
        <FeedbackToast
          message={toast.message}
          tone={toast.tone}
          onDone={() => setToast(null)}
        />
      )}
    </section>
  );
}
