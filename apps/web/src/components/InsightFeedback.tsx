"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { INSIGHT_RATINGS, type InsightRating } from "@frame/core/constants";
import { submitFeedback } from "@/lib/feedback/actions";

type Status = "idle" | "saving" | "saved" | "error";

const RATING_KEY: Record<InsightRating, string> = {
  useful: "ratingUseful",
  somewhat_useful: "ratingSomewhat",
  wrong: "ratingWrong",
  unclear: "ratingUnclear",
};

export function InsightFeedback({
  insightId,
  initialRating,
  initialComment,
}: {
  insightId: string;
  initialRating: InsightRating | null;
  initialComment: string;
}) {
  const t = useTranslations("report");
  const tc = useTranslations("common");
  const [rating, setRating] = useState<InsightRating | null>(initialRating);
  const [comment, setComment] = useState(initialComment);
  const [savedComment, setSavedComment] = useState(initialComment);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);

  async function save(nextRating: InsightRating, nextComment: string) {
    setStatus("saving");
    setError(null);
    const res = await submitFeedback({
      insightId,
      rating: nextRating,
      comment: nextComment.trim() || null,
    });
    if (res.error) {
      setStatus("error");
      setError(tc("error"));
      return;
    }
    setSavedComment(nextComment);
    setStatus("saved");
  }

  function handleRate(next: InsightRating) {
    setRating(next);
    save(next, comment);
  }

  function handleCommentBlur() {
    if (rating && comment !== savedComment) {
      save(rating, comment);
    }
  }

  return (
    <div className="mt-5 border-t border-line pt-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-medium text-muted">
          {t("wasUseful")}
        </span>
        {INSIGHT_RATINGS.map((option) => {
          const selected = rating === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => handleRate(option.value)}
              aria-pressed={selected}
              className="rounded-[var(--round-chip)] border px-2.5 py-1 text-xs font-medium transition-colors"
              style={
                selected
                  ? {
                      backgroundColor: "var(--ink)",
                      color: "var(--page)",
                      borderColor: "var(--ink)",
                    }
                  : {
                      borderColor: "var(--line-strong)",
                      color: "var(--secondary)",
                    }
              }
            >
              {t(RATING_KEY[option.value])}
            </button>
          );
        })}
        {status === "saving" && (
          <span className="text-xs text-muted">{t("feedbackSaving")}</span>
        )}
        {status === "saved" && (
          <span className="text-xs" style={{ color: "var(--success)" }}>
            {t("feedbackSaved")}
          </span>
        )}
      </div>

      {rating && (
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          onBlur={handleCommentBlur}
          placeholder={t("notePlaceholder")}
          rows={2}
          maxLength={1000}
          className="mt-2 w-full rounded-[var(--round-input)] border border-line bg-transparent px-3 py-2 text-sm outline-none focus:border-line-strong"
        />
      )}

      {error && (
        <p className="mt-1 text-xs" style={{ color: "var(--danger)" }}>
          {error}
        </p>
      )}
    </div>
  );
}
