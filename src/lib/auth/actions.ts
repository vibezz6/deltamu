"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { DASHBOARD_PATH, ONBOARDING_PATH } from "@/lib/auth/routes";
import { parseAuthIdentifier } from "@/lib/auth/username";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import {
  createServiceRoleClient,
  isServiceRoleConfigured,
} from "@/lib/supabase/service";

export interface AuthFormState {
  error?: string;
  message?: string;
}

const NOT_CONNECTED: AuthFormState = {
  error: "Supabase isn’t connected yet — see SETUP.md, then try again.",
};

function readCredentials(formData: FormData) {
  const identifier = String(
    formData.get("identifier") ?? formData.get("email") ?? "",
  ).trim();
  return {
    identifier,
    password: String(formData.get("password") ?? ""),
  };
}

const VALID_HOST_RE = /^[a-zA-Z0-9.-]+(?::\d{1,5})?$/;

async function resolveOrigin(): Promise<string> {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (explicit) return explicit;

  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl && VALID_HOST_RE.test(vercelUrl)) {
    return `https://${vercelUrl}`;
  }

  const headerList = await headers();
  const rawHost = (
    headerList.get("x-forwarded-host") ??
    headerList.get("host") ??
    ""
  ).trim();
  if (!rawHost || !VALID_HOST_RE.test(rawHost)) return "";

  const rawProto = headerList.get("x-forwarded-proto")?.trim();
  const proto = rawProto === "http" ? "http" : "https";
  return `${proto}://${rawHost}`;
}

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
 * Create an account with either:
 *  - a simple username + password (provisioned immediately via service-role
 *    with auto-confirmed synthetic email + completed profile, zero inbox step)
 *  - or a standard email + password via Supabase email verification.
 */
export async function signUpAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) return NOT_CONNECTED;

  const { identifier, password } = readCredentials(formData);
  const parsed = parseAuthIdentifier(identifier);
  if (!parsed.ok) return { error: parsed.error };
  if (password.length < 8) {
    return { error: "Use at least 8 characters for your password." };
  }

  const supabase = await createClient();

  if (parsed.kind === "username" && isServiceRoleConfigured()) {
    const admin = createServiceRoleClient();
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email: parsed.email,
      password,
      email_confirm: true,
      user_metadata: { username: parsed.username },
    });

    if (createErr || !created.user) {
      const msg = createErr?.message ?? "Could not create account.";
      if (/already|exists|registered/i.test(msg)) {
        return {
          error: "That username is already taken. Try another or sign in.",
        };
      }
      return { error: msg };
    }

    const nowIso = new Date().toISOString();
    await admin.from("profiles").upsert({
      id: created.user.id,
      display_name: parsed.username,
      terms_accepted_at: nowIso,
      onboarding_completed_at: nowIso,
    });

    const { error: signInErr } = await supabase.auth.signInWithPassword({
      email: parsed.email,
      password,
    });
    if (signInErr) return { error: signInErr.message };

    redirect(DASHBOARD_PATH);
  }

  const origin = await resolveOrigin();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.email,
    password,
    options: { emailRedirectTo: `${origin}/auth/callback` },
  });

  if (error) return { error: error.message };

  if (data.session) redirect(ONBOARDING_PATH);

  return {
    message:
      "Almost there — check your email for a link to confirm your account.",
  };
}

/** Sign in with username or email + password. */
export async function signInAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) return NOT_CONNECTED;

  const { identifier, password } = readCredentials(formData);
  const parsed = parseAuthIdentifier(identifier);
  if (!parsed.ok) return { error: parsed.error };
  if (!password) {
    return { error: "Enter your password to continue." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.email,
    password,
  });
  if (error) {
    if (/invalid/i.test(error.message)) {
      return { error: "Wrong username/email or password." };
    }
    return { error: error.message };
  }

  redirect(await postAuthDestination());
}

/** Sign out and return to the landing page. */
export async function signOutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}
