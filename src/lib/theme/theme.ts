/**
 * Theme primitives shared by the no-flash boot script and the client toggle.
 *
 * Strategy (explicit choice always wins; missing storage is dark):
 *   - "light"  → `<html class="light">`
 *   - "dark"   → `<html class="dark">`  (also the default when nothing is stored)
 *   - "system" → `<html class="light">` or `<html class="dark">` from
 *                `prefers-color-scheme`, kept in sync if the OS theme changes
 *
 * `:root` is Dark Obsidian, so a missing class never flashes light. `.light`
 * is the only opt-in to Studio Paper.
 */

export const THEME_STORAGE_KEY = "theme";

export type Theme = "light" | "system" | "dark";

/** Toggle order, left→right, for the segmented control. */
export const THEME_OPTIONS: readonly Theme[] = ["light", "system", "dark"] as const;

/** Narrow an arbitrary stored value to a {@link Theme}. Missing or unknown → dark. */
export function normalizeTheme(value: string | null | undefined): Theme {
  if (value === "light" || value === "dark" || value === "system") return value;
  return "dark";
}

/**
 * Inline, pre-paint boot script. Reads the persisted theme and sets `.light`
 * or `.dark` on `<html>` before the body paints. "system" follows the OS and
 * subscribes to later changes. Kept as a string so the root layout can inline
 * it (no hydration cost, no light flash).
 */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(t!=="light"&&t!=="dark"&&t!=="system")t="dark";var c=document.documentElement.classList;function paint(mode){c.remove("light","dark");c.add(mode);}if(t==="light"){paint("light");return;}if(t==="dark"){paint("dark");return;}var mq=window.matchMedia("(prefers-color-scheme: dark)");var sync=function(){paint(mq.matches?"dark":"light");};sync();if(mq.addEventListener)mq.addEventListener("change",sync);}catch(e){document.documentElement.classList.add("dark");}})();`;

let detachSystemListener: (() => void) | null = null;

function paintThemeClass(mode: "light" | "dark"): void {
  const classes = document.documentElement.classList;
  classes.remove("light", "dark");
  classes.add(mode);
}

/** Apply a theme choice to `<html>` immediately (client-only; no-op on server). */
export function applyThemeClass(theme: Theme): void {
  if (typeof document === "undefined") return;
  if (detachSystemListener) {
    detachSystemListener();
    detachSystemListener = null;
  }
  if (theme === "light") {
    paintThemeClass("light");
    return;
  }
  if (theme === "dark") {
    paintThemeClass("dark");
    return;
  }

  const media =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-color-scheme: dark)")
      : null;
  if (!media) {
    paintThemeClass("dark");
    return;
  }
  const sync = () => paintThemeClass(media.matches ? "dark" : "light");
  sync();
  const onChange = () => sync();
  media.addEventListener?.("change", onChange);
  detachSystemListener = () => media.removeEventListener?.("change", onChange);
}

/** Read the persisted theme, defaulting to "dark". Safe on the server. */
export function readStoredTheme(): Theme {
  if (typeof window === "undefined") return "dark";
  try {
    return normalizeTheme(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return "dark";
  }
}

/** Persist a theme choice, including "system", so a later load does not fall back to dark. */
export function storeTheme(theme: Theme): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage unavailable (private mode / blocked) — the choice just won't stick.
  }
}
