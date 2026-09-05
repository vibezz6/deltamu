"use server";

import { redirect } from "next/navigation";
import { DASHBOARD_PATH, LOGIN_PATH } from "@/lib/auth/routes";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export interface OnboardingState {
  error?: string;
}

/** Max display-name length; keeps the masthead tidy and matches a sane DB cap. */
const MAX_NAME = 60;

/**
 * Finish onboarding for the signed-in user: record their accepted terms and
 * chosen display name, then mark onboarding complete and head to /learn.
 *
 * Timestamps are written as ISO strings (the supabase-js equivalent of SQL
 * `now()`), which the row-level "update own profile" policy permits.
 */
export async function completeOnboardingAction(
  _prev: OnboardingState,
  formData: FormData,
): Promise<OnboardingState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase isn’t connected yet — see SETUP.md." };
  }

  const displayName = String(formData.get("display_name") ?? "").trim();
  const termsAccepted = formData.get("terms") === "accepted";

  if (!termsAccepted) {
    return { error: "Please accept the terms to continue." };
  }
  if (!displayName) {
    return { error: "Add a display name so we know what to call you." };
  }
  if (displayName.length > MAX_NAME) {
    return { error: `Keep your name under ${MAX_NAME} characters.` };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(LOGIN_PATH);
  }

  const now = new Date().toISOString();
  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: displayName,
      terms_accepted_at: now,
      onboarding_completed_at: now,
    })
    .eq("id", user.id);

  if (error) return { error: error.message };

  redirect(DASHBOARD_PATH);
}
