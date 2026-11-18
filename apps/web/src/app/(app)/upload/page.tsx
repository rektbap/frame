import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { UploadForm } from "@/components/UploadForm";

export default async function UploadPage() {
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
    <div className="mx-auto w-full max-w-2xl px-6 py-8 sm:px-8">
      <h1 className="text-[32px] font-bold leading-tight tracking-tight text-ink">
        Upload a roll
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-secondary">
        Upload a short sparring clip — a single round or a few key exchanges
        works best. Your videos are private to your account.
      </p>

      <UploadForm initialBelt={belt} />
    </div>
  );
}
