import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/lib/auth/actions";
import { DashboardVideos } from "@/components/DashboardVideos";
import type { VideoRow } from "@/lib/types";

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
    <div className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Your rolls</h1>
        <div className="flex items-center gap-3">
          <Link
            href="/upload"
            className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-zinc-50 transition-colors hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            Upload a roll
          </Link>
          <Link
            href="/settings"
            className="text-sm font-medium text-zinc-600 underline-offset-4 hover:underline dark:text-zinc-400"
          >
            Settings
          </Link>
          <form action={signOut}>
            <button
              type="submit"
              className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:border-zinc-400 dark:border-zinc-700 dark:text-zinc-300"
            >
              Sign out
            </button>
          </form>
        </div>
      </header>

      {error && (
        <p className="mt-8 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
          Could not load your rolls: {error.message}
        </p>
      )}

      {!error && videos.length === 0 && (
        <div className="mt-10 rounded-lg border border-dashed border-zinc-300 p-10 text-center dark:border-zinc-700">
          <h2 className="text-base font-semibold tracking-tight">
            No rolls yet
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-zinc-600 dark:text-zinc-400">
            Upload your first sparring video to get a roll review with the key
            moments and one training focus.
          </p>
          <Link
            href="/upload"
            className="mt-5 inline-block rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-50 transition-colors hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            Upload a roll
          </Link>
        </div>
      )}

      {!error && videos.length > 0 && <DashboardVideos initialVideos={videos} />}
    </div>
  );
}
