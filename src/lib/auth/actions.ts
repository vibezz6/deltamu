"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { DASHBOARD_PATH, ONBOARDING_PATH } from "@/lib/auth/routes";

/**
 * Shape returned to {@link https://react.dev/reference/react/useActionState useActionState}.
 * `error` renders inline; `message` carries a calm success note (e.g. "check
 * your email"). Both are optional so the initial state is simply `{}`.
 */
export interface AuthFormState {
  error?: string;
  message?: string;
}

const NOT_CONNECTED: AuthFormState = {
  error: "Supabase isn’t connected yet — see SETUP.md, then try again.",
};

function readCredentials(formData: FormData) {
  return {
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
  };
}

/**
 * Best-effort origin for the email confirmation redirect. Prefers an explicit
 * `NEXT_PUBLIC_SITE_URL`, otherwise reconstructs it from the request headers.
 */
async function resolveOrigin(): Promise<string> {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (explicit) return explicit;

  const headerList = await headers();
  const host =
    headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "";
  const proto = headerList.get("x-forwarded-proto") ?? "https";
  return host ? `${proto}://${host}` : "";
}

/** Resolve the post-auth landing: /onboarding until finished, else /dashboard. */
async function postAuthDestination(): Promise<string> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return DASHBOARD_PATH;

  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarding_completed_at")
    .eq("id", user.id)
    .maybeSingle();

  return profile?.onboarding_completed_at ? DASHBOARD_PATH : ONBOARDING_PATH;
}

/**
 * Create an account with email + password. Supabase emails a confirmation link
 * pointing at `/auth/callback`. When email confirmation is enabled (the default)
 * there is no session yet, so we surface a "check your email" message; if it is
 * disabled the returned session lets us head straight into onboarding.
 */
export async function signUpAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) return NOT_CONNECTED;

  const { email, password } = readCredentials(formData);
  if (!email || !password) {
    return { error: "Enter your email and a password to continue." };
  }
  if (password.length < 8) {
    return { error: "Use at least 8 characters for your password." };
  }

  const supabase = await createClient();
  const origin = await resolveOrigin();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${origin}/auth/callback` },
  });

  if (error) return { error: error.message };

  // Confirmation disabled → session present → go straight to onboarding.
  if (data.session) redirect(ONBOARDING_PATH);

  return {
    message:
      "Almost there — check your email for a link to confirm your account.",
  };
}

/** Sign in with email + password, then land on /onboarding (until finished) or /dashboard. */
export async function signInAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) return NOT_CONNECTED;

  const { email, password } = readCredentials(formData);
  if (!email || !password) {
    return { error: "Enter your email and password to continue." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };

  redirect(await postAuthDestination());
}

/** Sign out and return to the calm landing page. Safe to call unconfigured. */
export async function signOutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}
