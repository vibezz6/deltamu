"use client";

import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronDown, Search, Settings } from "lucide-react";
import { CommandPalette } from "@/components/CommandPalette";
import { MobileNav } from "@/components/MobileNav";
import {
  APP_NAV_LINKS,
  MOBILE_TAB_CODES,
  PRIMARY_NAV_CODES,
  SECONDARY_NAV_CODES,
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
  "sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-[var(--radius)] focus:bg-[var(--surface)] focus:px-4 focus:py-2 focus:text-sm focus:text-[var(--ink)] focus:shadow-[var(--focus-ring)]";

function mainClassName(pathname: string): string {
  if (pathname === "/map" || pathname.startsWith("/map/")) {
    return "w-full min-w-0 flex-1 px-0 py-0 pb-20 md:pb-0 md:flex md:h-[calc(100dvh-var(--nav-h))] md:min-h-0 md:flex-col md:overflow-hidden";
  }
  if (pathname === "/today") {
    return "mx-auto w-full min-w-0 max-w-5xl flex-1 px-4 py-6 pb-24 sm:px-6 md:py-10 md:pb-14";
  }
  if (pathname === "/review") {
    return "mx-auto flex w-full min-w-0 max-w-5xl flex-1 flex-col px-4 py-6 pb-24 sm:px-6 md:py-8 md:pb-12";
  }
  if (pathname === "/labs" || pathname === "/notebook" || pathname === "/mentor") {
    return "mx-auto flex w-full min-w-0 max-w-6xl flex-1 flex-col px-4 py-6 pb-24 sm:px-6 md:py-8 md:pb-12";
  }
  return "mx-auto w-full min-w-0 max-w-5xl flex-1 px-4 py-6 pb-24 sm:px-6 sm:py-8 md:px-8 md:pb-12";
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
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement | null>(null);
  const ready = deltaMu?.ready ?? false;
  const profile = useMemo(
    () =>
      computeOperativeProfile(
        deltaMu?.state ?? createInitialState(0),
        ready ? Date.now() : 0,
      ),
    [deltaMu?.state, ready],
  );

  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMoreOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [moreOpen]);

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

  const primaryLinks = APP_NAV_LINKS.filter((link) =>
    (PRIMARY_NAV_CODES as readonly string[]).includes(link.code),
  );
  const secondaryLinks = APP_NAV_LINKS.filter((link) =>
    (SECONDARY_NAV_CODES as readonly string[]).includes(link.code),
  );
  const secondaryActive = secondaryLinks.some((link) => active(link));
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

      {/* Whisper-Clean Desktop Top Bar: Δμ | Today · Map · Review · More ▾ | LVL · Search · Theme · Settings */}
      <header className="sticky top-0 z-30 hidden h-[var(--nav-h)] border-b border-[var(--hairline)] bg-[color-mix(in_srgb,var(--surface)_94%,transparent)] backdrop-blur-sm md:block">
        <div className="mx-auto grid h-full max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-6">
          <div className="flex items-center">
            <Link
              href="/today"
              className="atelier-serif inline-flex items-center gap-2 text-xl font-semibold tracking-tight text-[var(--ink)]"
            >
              <span>Δμ</span>
            </Link>
          </div>

          <nav aria-label="Primary" className="flex items-center gap-6">
            {primaryLinks.map((link) => (
              <TopLink
                key={link.code}
                link={link}
                active={active(link)}
                dueReviewCount={profile.dueReviewCount}
              />
            ))}

            <div ref={moreRef} className="relative">
              <button
                type="button"
                aria-expanded={moreOpen}
                aria-haspopup="menu"
                onClick={() => setMoreOpen((v) => !v)}
                className={cn(
                  "inline-flex min-h-11 items-center gap-1 border-b-2 px-0.5 text-sm outline-none transition-colors focus-visible:shadow-[var(--focus-ring)]",
                  secondaryActive || moreOpen
                    ? "border-[var(--accent)] text-[var(--ink)]"
                    : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]",
                )}
              >
                <span>More</span>
                <ChevronDown
                  className={cn("h-3.5 w-3.5 transition-transform", moreOpen && "rotate-180")}
                  aria-hidden
                />
              </button>

              {moreOpen ? (
                <div
                  role="menu"
                  className="absolute left-1/2 top-full z-50 mt-2 w-48 -translate-x-1/2 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-1.5 shadow-[var(--sheet-shadow)]"
                >
                  {secondaryLinks.map((link) => {
                    const isCurrent = active(link);
                    return (
                      <Link
                        key={link.code}
                        href={link.href}
                        role="menuitem"
                        aria-current={isCurrent ? "page" : undefined}
                        className={cn(
                          "flex min-h-10 items-center justify-between rounded-[var(--radius)] px-3 text-sm transition-colors",
                          isCurrent
                            ? "bg-[var(--surface-2)] font-medium text-[var(--ink)]"
                            : "text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]",
                        )}
                      >
                        <span>{link.label}</span>
                        {isCurrent ? (
                          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden />
                        ) : null}
                      </Link>
                    );
                  })}
                </div>
              ) : null}
            </div>
          </nav>

          <div className="flex items-center justify-end gap-1.5">
            <Link
              href="/character"
              className="mr-1 inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-3 font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
              title={`${profile.masteredCount} of ${profile.totalNodes} mastered`}
            >
              <span>LVL</span>
              <span className="tabular font-semibold text-[var(--ink)]">{profile.level}</span>
            </Link>

            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Search ⌘K"
              title="Search (⌘K)"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius)] border border-transparent text-[var(--muted)] outline-none hover:border-[var(--hairline)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
            >
              <Search className="h-[17px] w-[17px]" aria-hidden />
            </button>

            <QuickThemeButton />

            <Link
              href="/settings"
              aria-label="Settings"
              title="Settings"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius)] border border-transparent text-[var(--muted)] outline-none hover:border-[var(--hairline)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
            >
              <Settings className="h-[17px] w-[17px]" aria-hidden />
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

      {/* Whisper-Clean Mobile Header */}
      <header className="flex h-12 items-center justify-between gap-2 border-b border-[var(--hairline)] bg-[color-mix(in_srgb,var(--surface)_95%,transparent)] px-3 backdrop-blur-sm md:hidden">
        <Link href="/today" className="inline-flex min-h-10 items-center gap-2">
          <span className="atelier-serif text-lg font-semibold tracking-tight text-[var(--ink)]">Δμ</span>
        </Link>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            aria-label="Search ⌘K"
            title="Search (⌘K)"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius)] text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
          >
            <Search className="h-[17px] w-[17px]" aria-hidden />
          </button>
          <QuickThemeButton />
          <Link
            href="/settings"
            aria-label="Settings"
            title="Settings"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius)] text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
          >
            <Settings className="h-[17px] w-[17px]" aria-hidden />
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

      {/* Whisper-Clean Mobile Bottom Bar (4 clean tabs) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--hairline)] bg-[color-mix(in_srgb,var(--surface)_96%,transparent)] backdrop-blur-sm md:hidden"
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
                  "flex min-h-12 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap border-t-2 px-1 text-center text-xs font-medium",
                  isCurrent
                    ? "border-[var(--accent)] text-[var(--ink)]"
                    : "border-transparent text-[var(--muted)]",
                )}
              >
                <span className="truncate">{link.shortLabel}</span>
                {showDue ? (
                  <>
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]"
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
        "inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-0.5 text-sm outline-none transition-colors focus-visible:shadow-[var(--focus-ring)]",
        active
          ? "border-[var(--accent)] font-medium text-[var(--ink)]"
          : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]",
      )}
    >
      <span>{link.label}</span>
      {showDue ? (
        <span
          className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
          aria-label={`${dueReviewCount} due`}
        />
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
    ? "inline-flex min-h-10 items-center rounded-[var(--radius)] px-2.5 text-xs text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
    : "inline-flex min-h-10 w-full items-center justify-center truncate rounded-[var(--radius)] px-2 text-xs text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]";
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
