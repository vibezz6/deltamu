import { NextResponse, type NextRequest } from "next/server";
import { DASHBOARD_PATH, ONBOARDING_PATH } from "@/lib/auth/routes";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

/**
 * Email-verification / OAuth callback.
 *
 * Supabase sends the user here with a `?code=` after they click the link in
 * their confirmation email. We exchange that code for a session (the cookies
 * are written by the server client) and then route to onboarding if the
 * profile hasn't finished it yet, otherwise to the learn home.
 *
 * Stays graceful when unconfigured: there is no client to talk to, so we just
 * send the visitor back to /login.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(`${origin}/login`);
  }

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=missing_code`);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(`${origin}/login?error=verification_failed`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let destination = DASHBOARD_PATH;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("onboarding_completed_at")
      .eq("id", user.id)
      .maybeSingle();
    destination = profile?.onboarding_completed_at
      ? DASHBOARD_PATH
      : ONBOARDING_PATH;
  }

  return NextResponse.redirect(`${origin}${destination}`);
}
