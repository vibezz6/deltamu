import { useEffect } from "react";
import { NavLink } from "react-router-dom";
import { Brain, Settings } from "lucide-react";
import { RoutePageTransition } from "@/app/RoutePageTransition";
import { ComponentErrorBoundary } from "@/components/ComponentErrorBoundary";
import { usePreferences } from "@/stores/preferences";
import { cn } from "@/lib/cn";
import { formatAppVersion } from "@/lib/version";
import { ROUTES } from "@/app/navigation";

export function AppShell() {
  const focusMode = usePreferences((s) => s.focusMode);
  const toggleFocusMode = usePreferences((s) => s.toggleFocusMode);

  // Simple Mode wears the warm Lamplight "desk" edge-to-edge — the whole shell
  // surface is warm, reusing the same key-light bg treatment as an active
  // deep-work session. The app is Simple-Mode-only, so this is always on.
  useEffect(() => {
    if (typeof document === "undefined" || !document.body) return;
    document.body.classList.add("simple-mode-active");
    return () => document.body.classList.remove("simple-mode-active");
  }, []);

  // Focus-mode toggle (F). The ⌘K command palette and the [ sidebar toggle were
  // removed with the rest of the full-mode chrome. Ignore while typing, while a
  // dialog is open, or inside a deep-work STEM lesson (its own keymap owns keys).
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const isTyping =
        tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement)?.isContentEditable;
      const dialogOpen = document.querySelector('[role="dialog"][aria-modal="true"]');
      if (isTyping || dialogOpen) return;
      if (
        document.querySelector(".simple-step-ribbon") ||
        document.querySelector('[data-simple-deep-work="true"]')
      )
        return;
      if (e.key.toLowerCase() === "f" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        toggleFocusMode();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggleFocusMode]);

  return (
    <div className="flex min-h-screen bg-[var(--bg-app)]">
      <div className="flex min-h-screen min-w-0 flex-1 flex-col bg-[var(--bg-canvas)]">
        {/* Lamplight masthead — Simple Mode's minimal chrome: a quiet corner mark
            home + a single Settings gear (where theme + backups live). Hidden
            in-session (focusMode), like the rest of the chrome. */}
        <header
          className={cn(
            "simple-masthead app-chrome sticky top-0 z-10 flex h-[var(--topbar-height)] items-center justify-between gap-3 px-4 md:px-6",
            focusMode && "hidden",
          )}
        >
          <NavLink
            to={ROUTES.today}
            className="flex items-center gap-2.5"
            aria-label="Simplework — home"
            title="Simplework"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius)] border border-[var(--rule)] bg-[var(--bg-panel)] text-[var(--accent)]">
              <Brain size={15} aria-hidden />
            </span>
            <span className="simple-masthead-brand text-[15px] font-semibold tracking-tight text-[var(--text-heading)]">
              Simplework
            </span>
          </NavLink>
          <div className="flex items-center gap-3">
            <span
              className="font-mono text-[10px] tabular-nums text-[var(--text-subtle)]"
              title="App version"
            >
              {formatAppVersion()}
            </span>
            <NavLink
              to={ROUTES.settings}
              aria-label="Settings"
              title="Settings"
              className="flex h-8 w-8 items-center justify-center rounded-[var(--radius)] text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text)]"
            >
              <Settings size={16} aria-hidden />
            </NavLink>
          </div>
        </header>

        <main className={cn("flex-1", focusMode ? "pb-6" : "pb-[var(--mobile-nav-height)]")}>
          <ComponentErrorBoundary scope="page">
            <RoutePageTransition />
          </ComponentErrorBoundary>
        </main>
      </div>
    </div>
  );
}
