import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Handles the link from the password-reset email. Supabase redirects here with
// a one-time code; we exchange it for a session (sets cookies) and forward the
// user to the set-password page. Reused for any future code-based auth links.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") ?? "/dashboard";
  // Only allow local redirects (guard against open-redirect via ?next=).
  const next = nextParam.startsWith("/") ? nextParam : "/dashboard";

  if (!code) {
    return NextResponse.redirect(`${origin}/forgot-password?error=link`);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(`${origin}/forgot-password?error=link`);
  }

  return NextResponse.redirect(`${origin}${next}`);
}
