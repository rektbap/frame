import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export default async function ResetPasswordPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Reaching this page needs a valid recovery session (set by /auth/callback).
  if (!user) {
    const t = await getTranslations("auth");
    const tc = await getTranslations("common");
    return (
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-16">
        <Link href="/" className="mb-8 text-lg font-semibold tracking-tight">
          {tc("brand")}
        </Link>
        <h1 className="mb-2 text-2xl font-semibold tracking-tight">
          {t("resetInvalidTitle")}
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {t("resetInvalidBody")}
        </p>
        <Link
          href="/forgot-password"
          className="mt-6 inline-block text-sm font-medium text-zinc-900 underline-offset-4 hover:underline dark:text-zinc-50"
        >
          {t("requestNewLink")}
        </Link>
      </div>
    );
  }

  return <ResetPasswordForm />;
}
