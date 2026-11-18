import { createClient } from "@/lib/supabase/server";
import { AppNav } from "@/components/nav/AppNav";

// Shared chrome for every signed-in page. Sets `data-belt` from the user's
// profile so the belt-rank accent flows to the whole authed shell.
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let belt: string | null = null;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("belt_level")
      .eq("id", user.id)
      .maybeSingle();
    belt = (profile?.belt_level as string | null | undefined) ?? null;
  }

  return (
    <div
      data-belt={belt ?? undefined}
      className="flex min-h-full flex-1 flex-col"
    >
      <AppNav />
      <main className="flex-1">{children}</main>
    </div>
  );
}
