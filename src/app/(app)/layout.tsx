import Link from "next/link";
import { Settings } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { signOutAction } from "@/lib/auth/actions";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

/**
 * Resolve a friendly label for the masthead: the display name, falling back to
 * the email while onboarding is still in progress. Returns null when there is
 * no session or Supabase isn't configured, so the masthead degrades quietly.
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

  return profile?.display_name ?? user.email ?? null;
}

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const viewer = await getViewerLabel();

  return (
    <div className="flex min-h-full flex-col">
      <header className="border-b border-[var(--hairline)] bg-[var(--surface)]">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-6">
          <Link
            href="/learn"
            className="text-[15px] font-semibold tracking-tight text-[var(--ink)]"
          >
            Simplework
          </Link>

          <div className="flex items-center gap-2">
            {viewer ? (
              <>
                <span
                  className="max-w-[12rem] truncate text-sm text-[var(--muted)]"
                  title={viewer}
                >
                  {viewer}
                </span>
                <form action={signOutAction}>
                  <Button type="submit" variant="ghost" size="sm">
                    Sign out
                  </Button>
                </form>
              </>
            ) : null}

            {/* Settings gear placeholder — wired up in a later phase. */}
            <button
              type="button"
              aria-label="Settings"
              disabled
              title="Settings (coming soon)"
              className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius)] border border-transparent text-[var(--muted)] transition-colors hover:border-[var(--hairline)] hover:text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Settings className="h-[18px] w-[18px]" aria-hidden />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
        {children}
      </main>
    </div>
  );
}
