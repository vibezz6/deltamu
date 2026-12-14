"use client";

import { Suspense, useLayoutEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Search, Settings } from "lucide-react";
import { CommandPalette } from "@/components/CommandPalette";
import { MobileNav } from "@/components/MobileNav";
import {
  APP_NAV_LINKS,
  MOBILE_TAB_CODES,
  isOsNavActive,
  isStudyPath,
  type OsNavLink,
} from "@/components/osNav";
import { QuickThemeButton } from "@/lib/theme/QuickThemeButton";
import { DeltaMuProvider, useOptionalDeltaMuContext } from "@/features/deltamu/DeltaMuContext";
import { createInitialState } from "@/features/deltamu/mastery";
import { computeOperativeProfile } from "@/features/deltamu/operative";
import { clearLocalDeltaMuStorage } from "@/features/deltamu/storage";
import { cn } from "@/lib/cn";

export { APP_NAV_LINKS };

const SKIP =
  "sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:bg-[var(--surface)] focus:px-4 focus:py-2 focus:text-sm focus:text-[var(--ink)] focus:shadow-[var(--focus-ring)]";

function mainClassName(pathname: string): string {
  if (pathname === "/map" || pathname.startsWith("/map/")) {
    return "w-full min-w-0 flex-1 px-0 py-0 pb-24 md:pb-0 md:flex md:h-[calc(100dvh-var(--nav-h))] md:min-h-0 md:flex-col md:overflow-hidden";
  }
  if (pathname === "/today") {
    return "mx-auto w-full min-w-0 max-w-7xl flex-1 px-3 py-3 pb-24 sm:px-6 md:px-8 md:py-6 md:pb-10";
  }
  if (pathname === "/labs") {
    return "mx-auto w-full min-w-0 max-w-7xl flex-1 px-3 py-3 pb-24 sm:px-6 md:px-8 md:py-4 md:pb-6";
  }
  if (pathname === "/notebook" || pathname === "/mentor" || pathname === "/review") {
    return "mx-auto flex w-full min-w-0 max-w-7xl flex-1 flex-col px-3 py-3 pb-24 sm:px-5 md:px-6 md:py-3 md:pb-3";
  }
  return "mx-auto w-full min-w-0 max-w-7xl flex-1 px-4 py-6 pb-24 sm:px-6 sm:py-8 md:px-8 md:pb-10";
}

function SearchViewProbe({ onView }: { onView: (view: string | null) => void }) {
  const view = useSearchParams().get("view");
  useLayoutEffect(() => {
    onView(view);
  }, [onView, view]);
  return null;
}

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
  const [view, setView] = useState<string | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);
  const ready = deltaMu?.ready ?? false;
  const profile = useMemo(
    () =>
      computeOperativeProfile(
        deltaMu?.state ?? createInitialState(0),
        ready ? Date.now() : 0,
      ),
    [deltaMu?.state, ready],
  );

  const onSignOut = () => {
    if (deltaMu) deltaMu.resetForSignOut();
    else clearLocalDeltaMuStorage();
  };

  const active = (link: OsNavLink) => isOsNavActive(link, pathname, view);

  if (isStudyPath(pathname)) {
    return (
      <div className="min-h-full bg-[var(--bg)]">
        <a href="#main" className={SKIP}>
          Skip to content
        </a>
        <main id="main">{children}</main>
      </div>
    );
  }

  const tabs = APP_NAV_LINKS.filter((link) =>
    (MOBILE_TAB_CODES as readonly string[]).includes(link.code),
  );

  return (
    <div className="atelier-canvas flex min-h-full min-w-0 flex-col">
      <a href="#main" className={SKIP}>
        Skip to content
      </a>
      <Suspense fallback={null}>
        <SearchViewProbe onView={setView} />
      </Suspense>

      <header className="sticky top-0 z-30 hidden h-[var(--nav-h)] border-b border-[var(--hairline)] bg-[color-mix(in_srgb,var(--surface)_95%,transparent)] backdrop-blur-sm dark:bg-[color-mix(in_srgb,var(--bg)_95%,transparent)] md:block">
        <div className="mx-auto flex h-full max-w-7xl items-center gap-3 px-4 lg:gap-5 lg:px-8">
          <Link
            href="/today"
            className="atelier-serif shrink-0 text-xl font-semibold tracking-tight text-[var(--ink)]"
          >
            Δμ
          </Link>

          <nav
            aria-label="Primary"
            className="flex min-w-0 flex-1 items-center gap-3 overflow-x-auto lg:gap-5"
          >
            {APP_NAV_LINKS.map((link) => (
              <TopLink
                key={link.code}
                link={link}
                active={active(link)}
                dueReviewCount={profile.dueReviewCount}
              />
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1">
            <div className="mr-1 hidden items-center gap-2 xl:flex">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                LVL <span className="tabular text-[var(--ink)]">{profile.level}</span>
              </span>
              <div
                className="h-1 w-14 bg-[var(--hairline)]"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={profile.masteryPct}
                aria-label="Nodes mastered"
              >
                <div className="h-full bg-[var(--accent)]" style={{ width: `${profile.masteryPct}%` }} />
              </div>
              <span className="tabular font-mono text-[10px] text-[var(--muted)]">
                {profile.masteredCount}/{profile.totalNodes}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Search ⌘K"
              title="Search (⌘K)"
              className="inline-flex h-11 shrink-0 items-center gap-2 border border-[var(--hairline)] px-2.5 text-xs text-[var(--muted)] outline-none hover:border-[var(--ink)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
            >
              <Search className="h-4 w-4 shrink-0" aria-hidden />
              <span className="hidden xl:inline">Search</span>
              <kbd className="tabular shrink-0 font-mono text-[10px]">⌘K</kbd>
            </button>
            <QuickThemeButton />
            <Link
              href="/settings"
              aria-label="Settings"
              title="Settings"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
            >
              <Settings className="h-[18px] w-[18px]" aria-hidden />
            </Link>
            <AccountControl
              viewer={viewer}
              supabaseConfigured={supabaseConfigured}
              signOutAction={signOutAction}
              onSignOut={onSignOut}
              compact
            />
          </div>
        </div>
      </header>

      <header className="flex items-center justify-between gap-2 border-b border-[var(--hairline)] bg-[color-mix(in_srgb,var(--surface)_95%,transparent)] px-3 backdrop-blur-sm md:hidden">
        <Link href="/today" className="inline-flex min-h-11 items-center gap-2">
          <span className="atelier-serif text-lg font-semibold tracking-tight text-[var(--ink)]">Δμ</span>
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--ink)]">
            DeltaMu
          </span>
        </Link>
        <div className="flex items-center">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            aria-label="Search ⌘K"
            title="Search (⌘K)"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
          >
            <Search className="h-[18px] w-[18px]" aria-hidden />
          </button>
          <QuickThemeButton />
          <Link
            href="/settings"
            aria-label="Settings"
            title="Settings"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
          >
            <Settings className="h-[18px] w-[18px]" aria-hidden />
          </Link>
          <MobileNav
            links={APP_NAV_LINKS}
            pathname={pathname}
            isActive={active}
            dueReviewCount={profile.dueReviewCount}
            viewer={viewer}
            supabaseConfigured={supabaseConfigured}
            signOutAction={signOutAction}
            onSignOut={onSignOut}
          />
        </div>
      </header>

      <main id="main" className={mainClassName(pathname)}>
        {children}
      </main>

      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />

      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--hairline)] bg-[color-mix(in_srgb,var(--surface)_95%,transparent)] backdrop-blur-sm md:hidden"
      >
        <div className="flex">
          {tabs.map((link) => {
            const isCurrent = active(link);
            const showDue = link.code === "04" && profile.dueReviewCount > 0;
            return (
              <Link
                key={link.code}
                href={link.href}
                aria-current={isCurrent ? "page" : undefined}
                className={cn(
                  "flex min-h-12 min-w-0 flex-1 items-center justify-center gap-1 whitespace-nowrap border-t-2 px-1 text-center font-mono text-[10px] uppercase leading-none tracking-[0.06em]",
                  isCurrent
                    ? "border-[var(--accent)] text-[var(--accent)]"
                    : "border-transparent text-[var(--muted)]",
                )}
              >
                <span className="truncate">{link.shortLabel}</span>
                {showDue ? (
                  <>
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--ochre)]"
                      aria-hidden="true"
                    />
                    <span className="sr-only">{profile.dueReviewCount} due</span>
                  </>
                ) : null}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

function TopLink({
  link,
  active,
  dueReviewCount,
}: {
  link: OsNavLink;
  active: boolean;
  dueReviewCount: number;
}) {
  const showDue = link.code === "04" && dueReviewCount > 0;
  return (
    <Link
      href={link.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-0.5 text-sm outline-none focus-visible:shadow-[var(--focus-ring)]",
        active
          ? "border-[var(--accent)] text-[var(--ink)]"
          : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]",
      )}
    >
      <span>{link.label}</span>
      {showDue ? (
        <span className="tabular text-[10px] text-[var(--ochre)]" aria-label={`${dueReviewCount} due`}>
          {dueReviewCount}
        </span>
      ) : null}
    </Link>
  );
}

function AccountControl({
  viewer,
  supabaseConfigured,
  signOutAction,
  onSignOut,
  compact = false,
}: {
  viewer: string | null;
  supabaseConfigured: boolean;
  signOutAction: () => Promise<void>;
  onSignOut: () => void;
  compact?: boolean;
}) {
  const itemClass = compact
    ? "inline-flex min-h-11 items-center px-2 text-xs text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
    : "inline-flex min-h-11 w-full items-center justify-center truncate px-2 text-xs text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]";
  if (viewer) {
    return (
      <form action={signOutAction} onSubmit={onSignOut} className={compact ? "shrink-0" : "min-w-0 flex-1"}>
        <button type="submit" title={viewer} className={itemClass}>
          Sign out
        </button>
      </form>
    );
  }
  if (!supabaseConfigured) return null;
  return (
    <Link href="/login" className={itemClass}>
      Sign in
    </Link>
  );
}
