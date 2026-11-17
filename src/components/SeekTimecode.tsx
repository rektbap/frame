"use client";

import type { ReactNode } from "react";

// A timecode that seeks the player when tapped (listened for in ReportPlayer).
export function SeekTimecode({
  seconds,
  children,
}: {
  seconds: number;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={() =>
        window.dispatchEvent(
          new CustomEvent("frame:seek", { detail: seconds }),
        )
      }
      className="font-mono text-base font-medium underline-offset-4 hover:underline"
      style={{ color: "var(--signal)" }}
    >
      {children}
    </button>
  );
}
