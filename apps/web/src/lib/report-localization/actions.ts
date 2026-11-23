"use server";

import { getOrCreateReportTranslation } from "@/lib/report-localization/translate";

// Client-callable retry for a failed French translation. Returns only a status;
// on success the caller refreshes so the page re-renders from the now-warm cache.
export async function retryReportTranslation(
  reportId: string,
): Promise<{ status: "ready" | "failed" }> {
  const res = await getOrCreateReportTranslation(reportId);
  return { status: res.status };
}
