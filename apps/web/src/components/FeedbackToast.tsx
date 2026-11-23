"use client";

import { useEffect } from "react";

// Non-blocking status toast (role=status so changes are announced). Auto-dismisses.
export function FeedbackToast({
  message,
  onDone,
  tone = "neutral",
}: {
  message: string;
  onDone: () => void;
  tone?: "neutral" | "error";
}) {
  useEffect(() => {
    const t = setTimeout(onDone, 3200);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-4 right-4 z-[70] mx-auto flex max-w-sm items-center gap-4 rounded-[var(--round-control)] border px-4 py-3 text-sm shadow-[0_12px_34px_rgba(0,0,0,0.5)] sm:left-auto sm:right-6"
      style={
        tone === "error"
          ? {
              borderColor: "color-mix(in srgb, var(--danger) 45%, transparent)",
              backgroundColor: "color-mix(in srgb, var(--danger) 12%, var(--surface))",
              color: "var(--ink)",
            }
          : {
              borderColor: "var(--line-strong)",
              backgroundColor: "var(--surface-hover)",
              color: "var(--ink)",
            }
      }
    >
      {message}
    </div>
  );
}
