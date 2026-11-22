"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { retryReportTranslation } from "@/lib/report-localization/actions";

// Shown when the French translation couldn't be produced: the canonical report
// stays fully visible above/below; this is a localized notice + a Retry that
// re-attempts and, on success, refreshes so the page renders the French version.
export function ReportTranslationNotice({ reportId }: { reportId: string }) {
  const t = useTranslations("reportI18n");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [stillFailed, setStillFailed] = useState(false);

  function retry() {
    setStillFailed(false);
    startTransition(async () => {
      const res = await retryReportTranslation(reportId);
      if (res.status === "ready") router.refresh();
      else setStillFailed(true);
    });
  }

  return (
    <div
      role="status"
      className="mt-5 flex flex-col gap-2 rounded-[var(--round-control)] border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
      style={{
        borderColor: "color-mix(in srgb, var(--warning) 35%, transparent)",
        backgroundColor: "color-mix(in srgb, var(--warning) 10%, transparent)",
        color: "var(--warning)",
      }}
    >
      <span>{t("failureNotice")}</span>
      <button
        type="button"
        onClick={retry}
        disabled={pending}
        className="frame-focus-ring inline-flex min-h-[36px] shrink-0 items-center justify-center rounded-[var(--round-control)] border px-3 text-sm font-medium transition-colors disabled:opacity-60"
        style={{ borderColor: "currentColor" }}
      >
        {pending ? t("translating") : t("retryTranslation")}
      </button>
      {stillFailed && <span className="sr-only">{t("failureNotice")}</span>}
    </div>
  );
}
