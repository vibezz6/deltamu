import Link from "next/link";
import { Settings } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MobileNav } from "@/components/MobileNav";
import { signOutAction } from "@/lib/auth/actions";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

/** Primary masthead navigation (the dashboard is the brand link itself). */
const NAV_LINKS = [
  { href: "/learn", label: "Lessons" },
  { href: "/plan", label: "Plan" },
  { href: "/notes", label: "Notes" },
  { href: "/review", label: "Review" },
] as const;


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
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3 sm:gap-6">
            <Link
              href="/dashboard"
              className="text-[15px] font-semibold tracking-tight text-[var(--ink)]"
            >
              Simplework
            </Link>
            <nav className="hidden items-center gap-5 sm:flex">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-sm text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
            <MobileNav links={NAV_LINKS} />
          </div>

          <div className="flex items-center gap-2">
            {viewer ? (
              <>
                <span
                  className="hidden max-w-[12rem] truncate text-sm text-[var(--muted)] sm:inline"
                  title={viewer}
                >
                  {viewer}
                </span>
                <form action={signOutAction} className="hidden sm:block">
                  <Button type="submit" variant="ghost" size="sm">
                    Sign out
                  </Button>
                </form>
              </>
            ) : null}

            <Link
              href="/settings"
              aria-label="Settings"
              title="Settings"
              className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius)] border border-transparent text-[var(--muted)] outline-none transition-colors hover:border-[var(--hairline)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
            >
              <Settings className="h-[18px] w-[18px]" aria-hidden />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {children}
      </main>
    </div>
  );
}
