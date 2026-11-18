import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DashboardVideos } from "@/components/DashboardVideos";
import type { VideoRow } from "@frame/core/types";

const ACCENT_CTA =
  "frame-focus-ring inline-flex w-fit items-center rounded-[var(--round-control)] px-4 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data, error } = await supabase
    .from("videos")
    .select(
      "id, title, analysis_goal, created_at, analysis_jobs(id, status, started_at, error_message)",
    )
    .order("created_at", { ascending: false });

  const videos = (data ?? []) as unknown as VideoRow[];

  return (
    <div className="mx-auto w-full max-w-[1240px] px-6 py-8 sm:px-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[32px] font-bold leading-tight tracking-tight text-ink">
            Your rolls
          </h1>
          <p className="mt-1 text-sm text-secondary">
            Upload a sparring clip and review the moments that changed the
            round.
          </p>
        </div>
        <Link
          href="/upload"
          className={ACCENT_CTA}
          style={{
            backgroundColor: "var(--frame-accent)",
            color: "var(--frame-on-accent)",
          }}
        >
          Upload a roll
        </Link>
      </header>

      {error && (
        <p
          className="mt-8 rounded-[var(--round-control)] border px-4 py-3 text-sm"
          style={{
            borderColor: "color-mix(in srgb, var(--danger) 30%, transparent)",
            backgroundColor: "color-mix(in srgb, var(--danger) 8%, transparent)",
            color: "var(--danger)",
          }}
        >
          Could not load your rolls: {error.message}
        </p>
      )}

      {!error && videos.length === 0 && (
        <div className="mx-auto mt-10 max-w-[680px] rounded-[var(--round-large)] border border-line bg-surface p-10 text-center">
          <h2 className="text-lg font-semibold tracking-tight text-ink">
            Your first roll starts here
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-secondary">
            Upload a sparring video to get a roll review — the key moments, the
            likely cause, and one clear training focus.
          </p>
          <Link
            href="/upload"
            className={`${ACCENT_CTA} mt-6`}
            style={{
              backgroundColor: "var(--frame-accent)",
              color: "var(--frame-on-accent)",
            }}
          >
            Upload a roll
          </Link>
        </div>
      )}

      {!error && videos.length > 0 && <DashboardVideos initialVideos={videos} />}
    </div>
  );
}
