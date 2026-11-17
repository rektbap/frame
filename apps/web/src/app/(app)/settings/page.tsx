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
    <div className="mx-auto w-full max-w-2xl px-6 py-8">
      <h1 className="font-display text-2xl font-bold tracking-tight">
        Settings
      </h1>

      <section className="mt-8">
        <p className="text-xs font-medium text-muted">Account</p>
        <p className="mt-2 text-sm text-ink">{email}</p>
      </section>

      <section className="mt-8">
        <p className="text-xs font-medium text-muted">Profile</p>
        <p className="mb-3 mt-1 text-sm text-secondary">
          Your belt level is passed to the model as context for roll reviews.
        </p>
        <SettingsForm initialBelt={belt} />
      </section>

      <section className="mt-10 border-t border-line pt-6">
        <form action={signOut}>
          <button
            type="submit"
            className="rounded-[var(--round-control)] border border-line-strong px-3 py-1.5 text-sm font-medium text-secondary transition-colors hover:text-ink"
          >
            Sign out
          </button>
        </form>
      </section>
    </div>
  );
}
