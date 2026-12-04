"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/cn";

interface MobileNavProps {
  links: ReadonlyArray<{ href: string; label: string }>;
}

/**
 * MobileNav — the small-screen disclosure for the masthead links. A quiet
 * hairline panel (no drawer, no overlay theatrics); closes on navigation,
 * outside click, and Escape. Hidden at `md:` and up, where the inline nav renders.
 */
export function MobileNav({ links }: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pathname = usePathname() ?? "";

  // Close when the route changes — Next keeps the layout (and this island)
  // mounted across client-side navigation.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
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
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius)] border border-transparent text-[var(--muted)] outline-none transition-colors hover:border-[var(--hairline)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
      >
        {open ? (
          <X className="h-[18px] w-[18px]" aria-hidden />
        ) : (
          <Menu className="h-[18px] w-[18px]" aria-hidden />
        )}
      </button>

      {open ? (
        <nav
          id="mobile-nav-menu"
          aria-label="Primary"
          className="absolute left-0 top-full z-50 mt-2 w-52 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-1"
        >
          {links.map((link) => {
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
                  "block rounded-[var(--radius)] px-3 py-2.5 text-sm outline-none transition-colors focus-visible:shadow-[var(--focus-ring)]",
                  active
                    ? "bg-[var(--bg)] font-medium text-[var(--ink)] underline decoration-[var(--accent)] decoration-2 underline-offset-4"
                    : "text-[var(--muted)] hover:text-[var(--ink)]",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      ) : null}
    </div>
  );
}
