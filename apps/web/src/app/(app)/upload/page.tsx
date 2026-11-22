import Image from "next/image";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { UploadForm } from "@/components/UploadForm";

const TIPS = [
  { no: "01", key: "tip1" },
  { no: "02", key: "tip2" },
  { no: "03", key: "tip3" },
] as const;

export default async function UploadPage() {
  const t = await getTranslations("upload");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("belt_level")
    .eq("id", user.id)
    .maybeSingle();
  const belt = (profile?.belt_level as string | null | undefined) ?? null;

  return (
    <div className="mx-auto w-full max-w-[1240px] px-6 py-8 sm:px-8">
      <div className="grid gap-10 lg:grid-cols-[1.9fr_1fr] lg:gap-14">
        <div className="min-w-0">
          <h1 className="text-[32px] font-bold leading-tight tracking-tight text-ink">
            {t("title")}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-secondary">
            {t("intro")}
          </p>

          <UploadForm initialBelt={belt} />
        </div>

        {/* Editorial side panel — brand imagery, not a user upload */}
        <aside className="hidden lg:block">
          <div className="sticky top-[88px] overflow-hidden rounded-[var(--round-large)] border border-line bg-surface">
            <div className="relative h-40">
              <Image
                src="/brand/grip-detail.webp"
                alt=""
                fill
                sizes="400px"
                className="object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(0deg,var(--frame-surface) 0%,transparent 70%)",
                }}
              />
            </div>
            <div className="relative p-5">
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  backgroundImage: "url('/brand/tatami-grid.svg')",
                  opacity: 0.1,
                }}
              />
              <p className="relative text-[11px] font-extrabold uppercase tracking-[0.18em] text-muted">
                {t("tipsEyebrow")}
              </p>
              <ul className="relative mt-4 flex flex-col gap-4">
                {TIPS.map((tip) => (
                  <li key={tip.no} className="flex gap-3">
                    <span
                      className="mt-0.5 shrink-0 font-mono text-xs font-bold tabular-nums"
                      style={{ color: "var(--frame-accent)" }}
                    >
                      {tip.no}
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-ink">
                        {t(`${tip.key}Title`)}
                      </span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-secondary">
                        {t(`${tip.key}Body`)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
