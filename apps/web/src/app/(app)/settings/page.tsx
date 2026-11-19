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
    <div className="mx-auto w-full max-w-2xl px-6 py-8 sm:px-8">
      <h1 className="text-[32px] font-bold leading-tight tracking-tight text-ink">
        Settings
      </h1>

      <div className="mt-8 flex flex-col gap-5">
        {/* Account */}
        <section className="rounded-[var(--round-surface)] border border-line bg-surface p-5 sm:p-6">
          <h2 className="text-sm font-semibold text-ink">Account</h2>
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-sm text-secondary">{email}</p>
          </div>
        </section>

        {/* Belt theme */}
        <section className="rounded-[var(--round-surface)] border border-line bg-surface p-5 sm:p-6">
          <h2 className="text-sm font-semibold text-ink">Belt rank</h2>
          <p className="mb-4 mt-1 text-sm leading-relaxed text-secondary">
            Sets your interface accent and gives the model context for reviews.
            It never changes the logo or the analysis itself.
          </p>
          <SettingsForm initialBelt={belt} />
        </section>

        {/* Sign out */}
        <section className="rounded-[var(--round-surface)] border border-line bg-surface p-5 sm:p-6">
          <h2 className="text-sm font-semibold text-ink">Session</h2>
          <form action={signOut} className="mt-3">
            <button
              type="submit"
              className="frame-focus-ring rounded-[var(--round-control)] border border-line-strong px-3 py-1.5 text-sm font-medium text-secondary transition-colors hover:text-ink"
            >
              Sign out
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
