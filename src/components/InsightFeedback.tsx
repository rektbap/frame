"use client";

import { useState } from "react";
import { INSIGHT_RATINGS, type InsightRating } from "@/lib/constants";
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
    <div className="mt-5 border-t border-zinc-100 pt-4 dark:border-zinc-800/60">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-medium text-zinc-500">
          Was this useful?
        </span>
        {INSIGHT_RATINGS.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => handleRate(option.value)}
            aria-pressed={rating === option.value}
            className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
              rating === option.value
                ? "border-zinc-900 bg-zinc-900 text-zinc-50 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                : "border-zinc-300 text-zinc-600 hover:border-zinc-400 dark:border-zinc-700 dark:text-zinc-400"
            }`}
          >
            {option.label}
          </button>
        ))}
        {status === "saving" && (
          <span className="text-xs text-zinc-400">Saving…</span>
        )}
        {status === "saved" && (
          <span className="text-xs text-green-600 dark:text-green-400">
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
          className="mt-2 w-full rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700"
        />
      )}

      {error && (
        <p className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p>
      )}
    </div>
  );
}
