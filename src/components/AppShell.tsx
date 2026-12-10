"use client";

import { Suspense, useLayoutEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Settings } from "lucide-react";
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
    return "w-full min-w-0 flex-1 px-0 py-0 pb-24 md:pb-0";
  }
  if (pathname === "/today") {
    return "mx-auto w-full min-w-0 max-w-6xl flex-1 px-3 py-3 pb-24 sm:px-4 md:pb-4";
  }
  return "mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 sm:py-8 md:pb-10";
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
    <div className="flex min-h-full bg-[var(--bg)]">
      <a href="#main" className={SKIP}>
        Skip to content
      </a>
      <Suspense fallback={null}>
        <SearchViewProbe onView={setView} />
      </Suspense>

      <aside className="hidden w-[220px] shrink-0 sticky top-0 h-screen flex-col border-r border-[var(--hairline)] bg-[var(--sunken)] md:flex">
        <Link
          href="/today"
          className="flex min-h-11 items-center gap-2 border-b border-[var(--hairline)] px-3"
        >
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center border border-[var(--hairline)] font-mono text-[11px] font-bold text-[var(--cyan)]">
            Δμ
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
            DeltaMu // OS
          </span>
        </Link>

        <nav aria-label="Primary" className="flex min-h-0 flex-1 flex-col overflow-y-auto py-2">
          {APP_NAV_LINKS.map((link) => (
            <RailLink
              key={link.code}
              link={link}
              active={active(link)}
              dueReviewCount={profile.dueReviewCount}
            />
          ))}
        </nav>

        <div className="shrink-0 border-t border-[var(--hairline)] px-3 py-3">
          <div className="flex items-baseline justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
            <span>
              LVL <span className="tabular text-[var(--ink)]">{profile.level}</span>
            </span>
            <span className="tabular">
              {profile.masteredCount}/{profile.totalNodes} NODES
            </span>
          </div>
          <div
            className="mt-2 h-1 w-full bg-[var(--hairline)]"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={profile.masteryPct}
            aria-label="Nodes mastered"
          >
            <div className="h-full bg-[var(--cyan)]" style={{ width: `${profile.masteryPct}%` }} />
          </div>
          <div className="mt-2 flex items-center gap-1">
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
            />
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-2 border-b border-[var(--hairline)] bg-[var(--sunken)] px-3 md:hidden">
          <Link href="/today" className="inline-flex min-h-11 items-center gap-2">
            <span className="font-mono text-sm font-bold text-[var(--cyan)]">Δμ</span>
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--ink)]">
              DeltaMu
            </span>
          </Link>
          <div className="flex items-center">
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
      </div>

      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--hairline)] bg-[var(--sunken)]/95 backdrop-blur-sm md:hidden"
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
                  "flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center px-0.5 text-center font-mono text-[10px] uppercase leading-tight tracking-[0.08em]",
                  isCurrent ? "text-[var(--ink)]" : "text-[var(--muted)]",
                )}
              >
                <span className="max-w-full truncate">{link.shortLabel}</span>
                {showDue ? (
                  <span className="tabular text-[var(--cyan)]">{profile.dueReviewCount}</span>
                ) : null}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

function RailLink({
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
        "relative flex min-h-11 items-center gap-2.5 px-3 font-mono text-[11px] uppercase tracking-[0.14em] outline-none focus-visible:shadow-[var(--focus-ring)]",
        active ? "text-[var(--ink)]" : "text-[var(--muted)] hover:text-[var(--ink)]",
      )}
    >
      <span
        className={cn(
          "absolute inset-y-2 left-0 w-0.5",
          active ? "bg-[var(--cyan)]" : "bg-transparent",
        )}
        aria-hidden
      />
      <span className="tabular w-6 shrink-0 text-[var(--cyan)]">{link.code}</span>
      <span className="min-w-0 flex-1 truncate">{link.label}</span>
      {showDue ? (
        <span className="tabular shrink-0 text-[var(--cyan)]" aria-label={`${dueReviewCount} due`}>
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
}: {
  viewer: string | null;
  supabaseConfigured: boolean;
  signOutAction: () => Promise<void>;
  onSignOut: () => void;
}) {
  if (viewer) {
    return (
      <form action={signOutAction} onSubmit={onSignOut} className="min-w-0 flex-1">
        <button
          type="submit"
          title={viewer}
          className="inline-flex min-h-11 w-full items-center justify-center truncate px-2 text-xs text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
        >
          Sign out
        </button>
      </form>
    );
  }
  if (!supabaseConfigured) return null;
  return (
    <Link
      href="/login"
      className="inline-flex min-h-11 min-w-0 flex-1 items-center justify-center px-2 text-xs text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
    >
      Sign in
    </Link>
  );
}
