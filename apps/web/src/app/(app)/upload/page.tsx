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
    <div className="mx-auto w-full max-w-2xl px-6 py-8">
      <h1 className="font-display text-2xl font-bold tracking-tight">
        Upload a roll
      </h1>
      <p className="mt-2 text-sm text-secondary">
        Upload a short sparring clip. Keep it under the size limit — a single
        round or a few key exchanges works best.
      </p>

      <UploadForm initialBelt={belt} />
    </div>
  );
}
