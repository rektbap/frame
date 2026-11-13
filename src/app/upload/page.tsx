import Link from "next/link";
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

  return (
    <div className="mx-auto w-full max-w-2xl flex-1 px-6 py-10">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Upload a roll</h1>
        <Link
          href="/dashboard"
          className="text-sm text-zinc-500 underline-offset-4 hover:underline"
        >
          Back to dashboard
        </Link>
      </header>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        Upload a short sparring clip. For the MVP, keep it under the size limit —
        a single round or a few key exchanges works best.
      </p>

      <UploadForm />
    </div>
  );
}
