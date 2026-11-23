"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { FeedbackToast } from "@/components/FeedbackToast";

// Shows the "Roll deleted." toast once after a delete redirects to /dashboard
// (?deleted=1), then strips the flag so a refresh or back-nav doesn't repeat it.
// Rendered at the page level so it works even when the deleted roll was the last
// one (the empty state replaces the list).
export function DeletedRollToast({ show }: { show: boolean }) {
  const t = useTranslations("deleteRoll");
  const [open, setOpen] = useState(show);

  useEffect(() => {
    if (!show) return;
    try {
      const params = new URLSearchParams(window.location.search);
      params.delete("deleted");
      const qs = params.toString();
      window.history.replaceState(
        null,
        "",
        qs ? `${window.location.pathname}?${qs}` : window.location.pathname,
      );
    } catch {
      // History API unavailable — the toast still shows; nothing else to do.
    }
  }, [show]);

  if (!open) return null;
  return <FeedbackToast message={t("toast")} onDone={() => setOpen(false)} />;
}
