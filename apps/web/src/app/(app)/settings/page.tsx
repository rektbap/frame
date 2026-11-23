import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/lib/auth/actions";
import { SettingsForm } from "@/components/SettingsForm";
import { LanguageSettingsSlot } from "@/components/i18n/LanguageSlots";
import { LOCALES_ENABLED } from "@/lib/flags";

export default async function SettingsPage() {
  const t = await getTranslations("settings");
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
        {t("title")}
      </h1>

      <div className="mt-8 flex flex-col gap-5">
        {/* Account */}
        <section className="rounded-[var(--round-surface)] border border-line bg-surface p-5 sm:p-6">
          <h2 className="text-sm font-semibold text-ink">{t("account")}</h2>
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-sm text-secondary">{email}</p>
          </div>
        </section>

        {/* Language */}
        {LOCALES_ENABLED && (
          <section className="rounded-[var(--round-surface)] border border-line bg-surface p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-ink">{t("language")}</h2>
            <p className="mb-4 mt-1 text-sm leading-relaxed text-secondary">
              {t("languageHint")}
            </p>
            <LanguageSettingsSlot />
          </section>
        )}

        {/* Belt theme */}
        <section className="rounded-[var(--round-surface)] border border-line bg-surface p-5 sm:p-6">
          <h2 className="text-sm font-semibold text-ink">{t("beltRank")}</h2>
          <p className="mb-4 mt-1 text-sm leading-relaxed text-secondary">
            {t("beltRankHint")}
          </p>
          <SettingsForm initialBelt={belt} />
        </section>

        {/* Sign out */}
        <section className="rounded-[var(--round-surface)] border border-line bg-surface p-5 sm:p-6">
          <h2 className="text-sm font-semibold text-ink">{t("session")}</h2>
          <form action={signOut} className="mt-3">
            <button
              type="submit"
              className="frame-focus-ring rounded-[var(--round-control)] border border-line-strong px-3 py-1.5 text-sm font-medium text-secondary transition-colors hover:text-ink"
            >
              {t("signOut")}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
