"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { updateTitle } from "@/lib/videos/titleActions";

// Quiet callout shown only when analysis produced a title that differs from the
// one in use (e.g. the user renamed during processing, so it was never applied).
// "Use title" adopts it as a user title; "Dismiss" hides it for this view only
// (session-local — it reappears on reload until the user acts on it).
export function AITitleSuggestion({
  videoId,
  suggestion,
}: {
  videoId: string;
  suggestion: string;
}) {
  const router = useRouter();
  const t = useTranslations("title");
  const [dismissed, setDismissed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (dismissed) return null;

  async function use() {
    setSaving(true);
    setError(null);
    const res = await updateTitle({ videoId, title: suggestion });
    setSaving(false);
    if (res.error) {
      setError(t("saveError"));
      return;
    }
    setDismissed(true);
    router.refresh();
  }

  return (
    <section
      className="mt-5 rounded-[var(--round-large)] border p-4 sm:px-5"
      style={{
        borderColor: "color-mix(in srgb, var(--frame-accent) 40%, var(--line))",
        backgroundColor:
          "color-mix(in srgb, var(--frame-accent) 10%, var(--surface))",
      }}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p
            className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: "var(--frame-accent)" }}
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z" />
            </svg>
            {t("suggestedBy")}
          </p>
          <p className="mt-1 break-words text-[15px] font-medium leading-snug text-ink">
            {suggestion}
          </p>
          {error && (
            <p className="mt-1 text-xs" style={{ color: "var(--danger)" }}>
              {error}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={use}
            disabled={saving}
            className="frame-focus-ring min-h-[44px] rounded-[var(--round-control)] border px-4 text-sm font-semibold text-ink transition-colors hover:bg-surface-hover disabled:opacity-50"
            style={{ borderColor: "var(--line-strong)" }}
          >
            {saving ? t("saving") : t("useTitle")}
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            disabled={saving}
            className="frame-focus-ring min-h-[44px] rounded-[var(--round-control)] px-3 text-sm font-medium text-secondary hover:text-ink disabled:opacity-50"
          >
            {t("dismiss")}
          </button>
        </div>
      </div>
    </section>
  );
}
