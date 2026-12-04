import { AppShell } from "@/components/AppShell";
import { signOutAction } from "@/lib/auth/actions";
import { formatAuthDisplayLabel } from "@/lib/auth/username";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

/**
 * Resolve a friendly label for the masthead: the display name, falling back to
 * the email/username while onboarding is still in progress. Returns null when
 * there is no session or Supabase isn't configured, so the masthead degrades quietly.
 */
async function getViewerLabel(): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();

  return profile?.display_name ?? formatAuthDisplayLabel(user.email) ?? null;
}

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const viewer = await getViewerLabel();

  return (
    <AppShell
      viewer={viewer}
      supabaseConfigured={isSupabaseConfigured()}
      signOutAction={signOutAction}
    >
      {children}
    </AppShell>
  );
}
