"use client";

import { useState } from "react";
import { INSIGHT_RATINGS, type InsightRating } from "@frame/core/constants";
import { submitFeedback } from "@/lib/feedback/actions";

type Status = "idle" | "saving" | "saved" | "error";

export function InsightFeedback({
  insightId,
  initialRating,
  initialComment,
}: {
  insightId: string;
  initialRating: InsightRating | null;
  initialComment: string;
}) {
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
      setError(res.error);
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
          Was this useful?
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
              {option.label}
            </button>
          );
        })}
        {status === "saving" && (
          <span className="text-xs text-muted">Saving…</span>
        )}
        {status === "saved" && (
          <span className="text-xs" style={{ color: "var(--success)" }}>
            Saved
          </span>
        )}
      </div>

      {rating && (
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          onBlur={handleCommentBlur}
          placeholder="Add an optional note…"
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
