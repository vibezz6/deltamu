/**
 * Theme primitives shared by the no-flash boot script and the client toggle.
 *
 * Strategy (three-way, explicit choice always wins):
 *   - "light"  → `<html class="light">`  (forces paper even on a dark OS)
 *   - "dark"   → `<html class="dark">`   (forces ink even on a light OS)
 *   - "system" → no class; CSS `@media (prefers-color-scheme)` decides, so the
 *                OS setting is honoured reactively without any JS round-trip.
 *
 * `globals.css` honours BOTH the explicit class AND the media query:
 *   :root                              → light tokens
 *   @media dark { :root:not(.light) }  → dark tokens when system/dark, never .light
 *   .dark                              → dark tokens always
 *
 * The init script below runs before first paint to apply the persisted choice,
 * so there is no light→dark flash on load. It is intentionally tiny and
 * dependency-free since it is inlined into the document.
 */

export const THEME_STORAGE_KEY = "theme";

export type Theme = "light" | "system" | "dark";

/** Toggle order, left→right, for the segmented control. */
export const THEME_OPTIONS: readonly Theme[] = ["light", "system", "dark"] as const;

/** Narrow an arbitrary stored value to a {@link Theme} ("system" is the default). */
export function normalizeTheme(value: string | null | undefined): Theme {
  return value === "light" || value === "dark" ? value : "system";
}

/**
 * Inline, pre-paint boot script. Reads the persisted theme and sets the right
 * class on `<html>` before the body paints. Kept as a string so the root layout
 * can drop it in via `dangerouslySetInnerHTML` (no hydration cost, no flash).
 */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)})||"system";var c=document.documentElement.classList;c.remove("light","dark");if(t==="dark"){c.add("dark");}else if(t==="light"){c.add("light");}}catch(e){}})();`;

/** Apply a theme choice to `<html>` immediately (client-only; no-op on server). */
export function applyThemeClass(theme: Theme): void {
  if (typeof document === "undefined") return;
  const classes = document.documentElement.classList;
  classes.remove("light", "dark");
  if (theme === "dark") classes.add("dark");
  else if (theme === "light") classes.add("light");
  // "system" → no class; the media query takes over.
}

/** Read the persisted theme, defaulting to "system". Safe on the server. */
export function readStoredTheme(): Theme {
  if (typeof window === "undefined") return "system";
  try {
    return normalizeTheme(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return "system";
  }
}

/** Persist a theme choice. "system" clears the key so the OS setting wins. */
export function storeTheme(theme: Theme): void {
  if (typeof window === "undefined") return;
  try {
    if (theme === "system") window.localStorage.removeItem(THEME_STORAGE_KEY);
    else window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage unavailable (private mode / blocked) — the choice just won't stick.
  }
}
