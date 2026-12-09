"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Settings } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MobileNav } from "@/components/MobileNav";
import { QuickThemeButton } from "@/lib/theme/QuickThemeButton";
import {
  DeltaMuProvider,
  useOptionalDeltaMuContext,
} from "@/features/deltamu/DeltaMuContext";
import { clearLocalDeltaMuStorage } from "@/features/deltamu/storage";
import { cn } from "@/lib/cn";

function isDeskPath(pathname: string): boolean {
  return /^\/learn\/[^/]+$/.test(pathname);
}

/** Primary masthead navigation for DeltaMu (4 clean daily tabs). */
export const APP_NAV_LINKS = [
  { href: "/today", label: "Today" },
  { href: "/map", label: "Map" },
  { href: "/review", label: "Review" },
  { href: "/notebook", label: "Notebook" },
] as const;

export function AppShell(props: {
  viewer: string | null;
  supabaseConfigured: boolean;
  signOutAction: () => Promise<void>;
  children: React.ReactNode;
}) {
  return (
    <DeltaMuProvider>
      <AppShellInner {...props} />
    </DeltaMuProvider>
  );
}

function AppShellInner({
  viewer,
  supabaseConfigured,
  signOutAction,
  children,
}: {
  viewer: string | null;
  supabaseConfigured: boolean;
  signOutAction: () => Promise<void>;
  children: React.ReactNode;
}) {
  const pathname = usePathname() ?? "";
  const deltaMu = useOptionalDeltaMuContext();

  if (isDeskPath(pathname)) {
    return <div className="min-h-full bg-[var(--bg)]">{children}</div>;
  }

  return (
    <div className="flex min-h-full flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-[var(--radius)] focus:bg-[var(--surface)] focus:px-4 focus:py-2 focus:text-sm focus:text-[var(--ink)] focus:shadow-[var(--focus-ring)]"
      >
        Skip to content
      </a>

      <header className="border-b border-[var(--hairline)] bg-[var(--bg)]">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3 md:gap-6">
            <Link
              href="/today"
              className="inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap text-[15px] font-semibold tracking-tight text-[var(--ink)]"
            >
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] font-mono text-[11px] font-bold text-[var(--accent)]">
                Δμ
              </span>
              <span>DeltaMu</span>
            </Link>

            <nav className="hidden items-center gap-5 md:flex" aria-label="Primary">
              {APP_NAV_LINKS.map((link) => {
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
                    className={cn(
                      "relative flex h-14 items-center whitespace-nowrap text-sm transition-colors",
                      active
                        ? "font-medium text-[var(--ink)] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[var(--accent)]"
                        : "text-[var(--muted)] hover:text-[var(--ink)]",
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <MobileNav links={APP_NAV_LINKS} />
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {viewer ? (
              <>
                <span
                  className="hidden max-w-[9rem] truncate text-sm text-[var(--muted)] md:inline"
                  title={viewer}
                >
                  {viewer}
                </span>
                <form
                  action={signOutAction}
                  onSubmit={() => {
                    if (deltaMu) deltaMu.resetForSignOut();
                    else clearLocalDeltaMuStorage();
                  }}
                >
                  <Button
                    type="submit"
                    variant="ghost"
                    size="sm"
                    className="whitespace-nowrap"
                  >
                    Sign out
                  </Button>
                </form>
              </>
            ) : supabaseConfigured ? (
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center whitespace-nowrap px-2.5 text-sm text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
              >
                Sign in
              </Link>
            ) : null}

            <QuickThemeButton />

            <Link
              href="/settings"
              aria-label="Settings"
              title="Settings"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius)] border border-transparent text-[var(--muted)] outline-none transition-colors hover:border-[var(--hairline)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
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
