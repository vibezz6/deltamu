import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ConnectSupabaseCard } from "@/components/ConnectSupabaseCard";
import { DASHBOARD_PATH, LOGIN_PATH } from "@/lib/auth/routes";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { OnboardingFlow } from "./OnboardingFlow";

export const metadata: Metadata = {
  title: "Welcome",
};

/** A friendly first guess at a display name from the email local part. */
function nameFromEmail(email: string | undefined): string {
  const local = email?.split("@")[0] ?? "";
  return local.replace(/[._-]+/g, " ").trim();
}

export default async function OnboardingPage() {
  // Unconfigured: no auth to onboard into — show the calm connect card.
  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto max-w-sm">
        <ConnectSupabaseCard />
      </div>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(LOGIN_PATH);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, onboarding_completed_at")
    .eq("id", user.id)
    .maybeSingle();

  // Already done — don't make them repeat it.
  if (profile?.onboarding_completed_at) {
    redirect(DASHBOARD_PATH);
  }

  return (
    <OnboardingFlow
      defaultName={profile?.display_name ?? nameFromEmail(user.email)}
    />
  );
}
