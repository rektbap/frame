"use client";

import { useTranslations } from "next-intl";

// Small, neutral helper under the roll title — says where the title came from,
// in text (not a colorful badge). Belt/AI accent is never used to encode this.
export type TitleSource = "filename" | "ai" | "user" | "legacy";

function Sparkle() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
      style={{ color: "var(--frame-accent)" }}
    >
      <path
        d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"
        fill="currentColor"
      />
    </svg>
  );
}

export function TitleProvenance({ source }: { source: TitleSource }) {
  const t = useTranslations("title");
  if (source === "ai") {
    return (
      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted">
        <Sparkle />
        {t("provAi")}
      </p>
    );
  }
  if (source === "user") {
    return (
      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted">
        <Sparkle />
        {t("provUser")}
      </p>
    );
  }
  if (source === "filename") {
    return <p className="mt-1.5 text-xs text-muted">{t("provFilename")}</p>;
  }
  // legacy — unknown provenance, treated as user-protected: stay quiet.
  return null;
}
