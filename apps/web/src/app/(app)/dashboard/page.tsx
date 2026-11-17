import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DashboardVideos } from "@/components/DashboardVideos";
import type { VideoRow } from "@frame/core/types";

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

  // No generated DB types yet — shape the embedded result explicitly.
  const videos = (data ?? []) as unknown as VideoRow[];

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-8">
      <header className="flex items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-bold tracking-tight">
          Your rolls
        </h1>
        <Link
          href="/upload"
          className="rounded-[var(--round-control)] px-4 py-2 text-sm font-medium transition-opacity hover:opacity-90"
          style={{ backgroundColor: "var(--ink)", color: "var(--page)" }}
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
        <div className="mt-10 rounded-[var(--round-surface)] border border-dashed border-line p-10 text-center">
          <h2 className="font-display text-base font-semibold tracking-tight">
            No rolls yet
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-secondary">
            Upload your first sparring video to get a roll review with the key
            moments and one training focus.
          </p>
          <Link
            href="/upload"
            className="mt-5 inline-block rounded-[var(--round-control)] px-4 py-2 text-sm font-medium transition-opacity hover:opacity-90"
            style={{ backgroundColor: "var(--ink)", color: "var(--page)" }}
          >
            Upload a roll
          </Link>
        </div>
      )}

      {!error && videos.length > 0 && <DashboardVideos initialVideos={videos} />}
    </div>
  );
}
