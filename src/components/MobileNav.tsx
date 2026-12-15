"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/cn";
import type { OsNavLink } from "@/components/osNav";

interface MobileNavProps {
  links: ReadonlyArray<OsNavLink>;
  pathname: string;
  isActive: (link: OsNavLink) => boolean;
  dueReviewCount: number;
  viewer: string | null;
  supabaseConfigured: boolean;
  signOutAction: () => Promise<void>;
  onSignOut: () => void;
}

/**
 * Mobile disclosure for every OS destination plus account controls.
 * Hidden at `md` and up, where the top editorial bar is the primary navigation.
 */
export function MobileNav({
  links,
  pathname,
  isActive,
  dueReviewCount,
  viewer,
  supabaseConfigured,
  signOutAction,
  onSignOut,
}: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative md:hidden">
      <button
        type="button"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="mobile-nav-menu"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius)] border border-transparent text-[var(--muted)] outline-none hover:border-[var(--hairline)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
      >
        {open ? (
          <X className="h-[18px] w-[18px]" aria-hidden />
        ) : (
          <Menu className="h-[18px] w-[18px]" aria-hidden />
        )}
      </button>

      {open ? (
        <div
          id="mobile-nav-menu"
          className="absolute right-0 top-full z-50 mt-2 w-56 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-1.5 shadow-[var(--sheet-shadow)]"
        >
          <nav aria-label="All destinations">
            {links.map((link) => {
              const active = isActive(link);
              const showDue = link.code === "04" && dueReviewCount > 0;
              return (
                <Link
                  key={link.code}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-10 items-center justify-between gap-3 rounded-[var(--radius)] px-3 text-sm outline-none focus-visible:shadow-[var(--focus-ring)]",
                    active
                      ? "bg-[var(--surface-2)] font-medium text-[var(--ink)]"
                      : "text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]",
                  )}
                >
                  <span className="min-w-0 flex-1 truncate">{link.label}</span>
                  {showDue ? (
                    <span className="h-2 w-2 rounded-full bg-[var(--accent)]" aria-label={`${dueReviewCount} due`} />
                  ) : null}
                </Link>
              );
            })}
          </nav>
          <div className="mt-1 border-t border-[var(--hairline)] p-1">
            {viewer ? (
              <form action={signOutAction} onSubmit={onSignOut}>
                <button
                  type="submit"
                  className="flex min-h-11 w-full items-center px-3 text-left text-sm text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
                >
                  Sign out
                </button>
              </form>
            ) : supabaseConfigured ? (
              <Link
                href="/login"
                className="flex min-h-11 items-center px-3 text-sm text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
              >
                Sign in
              </Link>
            ) : (
              <p className="px-3 py-2 text-xs text-[var(--muted)]">Local device</p>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
