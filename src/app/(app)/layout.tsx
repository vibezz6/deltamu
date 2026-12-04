import Link from "next/link";
import { headers } from "next/headers";
import { Settings } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MobileNav } from "@/components/MobileNav";
import { QuickThemeButton } from "@/lib/theme/QuickThemeButton";
import { signOutAction } from "@/lib/auth/actions";
import { formatAuthDisplayLabel } from "@/lib/auth/username";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

function isDeskPath(pathname: string): boolean {
  return /^\/learn\/[^/]+$/.test(pathname);
}

/** Primary masthead navigation for DeltaMu (4 clean daily tabs). */
const NAV_LINKS = [
  { href: "/today", label: "Today" },
  { href: "/map", label: "Map" },
  { href: "/review", label: "Review" },
  { href: "/notebook", label: "Notebook" },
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

  return profile?.display_name ?? formatAuthDisplayLabel(user.email) ?? null;
}

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const pathname = (await headers()).get("x-pathname") ?? "";
  if (isDeskPath(pathname)) {
    return <div className="min-h-full bg-[var(--bg)]">{children}</div>;
  }

  const viewer = await getViewerLabel();

  return (
    <div className="flex min-h-full flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-[var(--radius)] focus:bg-[var(--surface)] focus:px-4 focus:py-2 focus:text-sm focus:text-[var(--ink)] focus:shadow-[var(--focus-ring)]"
      >
        Skip to content
      </a>
      <header className="border-b border-[var(--hairline)] bg-[var(--bg)]">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-6">
          <div className="flex items-center gap-6">
            <Link
              href="/today"
              className="inline-flex items-center gap-2 text-[15px] font-semibold tracking-tight text-[var(--ink)]"
            >
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] font-mono text-[11px] font-bold text-[var(--accent)]">
                Δμ
              </span>
              <span>DeltaMu</span>
            </Link>
            <nav className="hidden items-center gap-5 sm:flex" aria-label="Primary">
              {NAV_LINKS.map((link) => {
                const onToday =
                  link.href === "/today" &&
                  (pathname === "/today" || pathname.startsWith("/dashboard"));
                const active =
                  onToday ||
                  (link.href !== "/today" &&
                    (pathname === link.href || pathname.startsWith(`${link.href}/`)));
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={
                      active
                        ? "text-sm font-medium text-[var(--ink)] underline decoration-[var(--accent)] decoration-2 underline-offset-[20px] transition-colors"
                        : "text-sm text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
                    }
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
            <MobileNav links={NAV_LINKS} />
          </div>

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
            ) : isSupabaseConfigured() ? (
              <Link
                href="/login"
                className="text-sm text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
              >
                Sign in
              </Link>
            ) : null}

            <QuickThemeButton />

            <Link
              href="/settings"
              aria-label="Settings"
              title="Settings"
              className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius)] border border-transparent text-[var(--muted)] outline-none transition-colors hover:border-[var(--hairline)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
            >
              <Settings className="h-[18px] w-[18px]" aria-hidden />
            </Link>
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {children}
      </main>
    </div>
  );
}
