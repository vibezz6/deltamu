import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { DASHBOARD_PATH, ONBOARDING_PATH } from "@/lib/auth/routes";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

/**
 * Email-verification / OAuth callback.
 *
 * Supports both PKCE `?code=` redirects and token-hash `?token_hash=&type=`
 * verification links. Once a session is established, routes to onboarding if
 * the profile hasn't finished it yet, otherwise to the dashboard.
 *
 * Stays graceful when unconfigured: there is no client to talk to, so we just
 * send the visitor back to /login.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const errParam = searchParams.get("error");

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(`${origin}/login`);
  }

  if (errParam) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(errParam)}`,
    );
  }

  const supabase = await createClient();

  if (tokenHash && type && ALLOWED_OTP_TYPES.has(type as EmailOtpType)) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as EmailOtpType,
    });
    if (error) {
      return NextResponse.redirect(`${origin}/login?error=verification_failed`);
    }
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return NextResponse.redirect(`${origin}/login?error=verification_failed`);
    }
  } else {
    return NextResponse.redirect(`${origin}/login?error=missing_code`);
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
