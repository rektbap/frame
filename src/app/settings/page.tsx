import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/lib/auth/actions";
import { SettingsForm } from "@/components/SettingsForm";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("email, belt_level")
    .eq("id", user.id)
    .maybeSingle();
  const email =
    (profile?.email as string | undefined) ?? user.email ?? "Unknown";
  const belt = (profile?.belt_level as string | null | undefined) ?? null;

  return (
    <div className="mx-auto w-full max-w-2xl flex-1 px-6 py-10">
      <Link
        href="/dashboard"
        className="text-sm text-zinc-500 underline-offset-4 hover:underline"
      >
        ← Back to dashboard
      </Link>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">Settings</h1>

      <section className="mt-8">
        <h2 className="text-xs font-medium uppercase tracking-wide text-zinc-500">
          Account
        </h2>
        <p className="mt-2 text-sm text-zinc-800 dark:text-zinc-200">{email}</p>
      </section>

      <section className="mt-8">
        <h2 className="text-xs font-medium uppercase tracking-wide text-zinc-500">
          Profile
        </h2>
        <p className="mb-3 mt-1 text-sm text-zinc-500">
          Your belt level is passed to the model as context for roll reviews.
        </p>
        <SettingsForm initialBelt={belt} />
      </section>

      <section className="mt-10 border-t border-zinc-200 pt-6 dark:border-zinc-800">
        <form action={signOut}>
          <button
            type="submit"
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:border-zinc-400 dark:border-zinc-700 dark:text-zinc-300"
          >
            Sign out
          </button>
        </form>
      </section>
    </div>
  );
}
