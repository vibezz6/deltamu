/**
 * Theme & Light Pink Palette primitives shared by the no-flash boot script and client toggles.
 *
 * Strategy (explicit choice always wins; missing storage defaults to Whisper-Clean Atelier Light + Sakura Pink):
 *   - Theme: "light" (default) | "system" | "dark"
 *   - Palette: "sakura" (default light pink) | "petal" (ultra-soft pastel pink) | "peony" (warm coral-blush pink) | "minimal" (monochrome paper & ink)
 */

export const THEME_STORAGE_KEY = "theme";
export const PALETTE_STORAGE_KEY = "deltamu_palette";

export type Theme = "light" | "system" | "dark";
export type ColorPalette = "sakura" | "petal" | "peony" | "minimal";

export const THEME_OPTIONS: readonly Theme[] = ["light", "system", "dark"] as const;
export const PALETTE_OPTIONS: readonly {
  id: ColorPalette;
  label: string;
  description: string;
  swatch: string;
  wash: string;
}[] = [
  {
    id: "sakura",
    label: "Sakura Pink",
    description: "Clean rose-pink buttons on soft blush archival paper.",
    swatch: "#cf527f",
    wash: "#fce8f0",
  },
  {
    id: "petal",
    label: "Petal Blush",
    description: "Ultra-soft pastel pink fills with deep plum ink.",
    swatch: "#f3b2c8",
    wash: "#fdeef4",
  },
  {
    id: "peony",
    label: "Peony Coral",
    description: "Warm sunlit coral-pink accents on cream paper.",
    swatch: "#d95d74",
    wash: "#fdebee",
  },
  {
    id: "minimal",
    label: "Minimal Ink",
    description: "Pure monochrome paper and charcoal ink with zero color noise.",
    swatch: "#18181b",
    wash: "#f4f4f5",
  },
] as const;

/** Narrow an arbitrary stored value to a {@link Theme}. Missing or unknown → light. */
export function normalizeTheme(value: string | null | undefined): Theme {
  if (value === "light" || value === "dark" || value === "system") return value;
  return "light";
}

/** Narrow an arbitrary stored value to a {@link ColorPalette}. Missing or unknown → sakura. */
export function normalizePalette(value: string | null | undefined): ColorPalette {
  if (value === "sakura" || value === "petal" || value === "peony" || value === "minimal") {
    return value;
  }
  return "sakura";
}

/**
 * Inline, pre-paint boot script. Applies persisted theme and color palette before
 * first paint so there is never a flash.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(t!=="light"&&t!=="dark"&&t!=="system")t="light";var p=localStorage.getItem(${JSON.stringify(
  PALETTE_STORAGE_KEY,
)});if(p!=="sakura"&&p!=="petal"&&p!=="peony"&&p!=="minimal")p="sakura";var d=document.documentElement;d.dataset.palette=p;var c=d.classList;function paint(mode){c.remove("light","dark");c.add(mode);d.dataset.theme=mode;}if(t==="light"){paint("light");return;}if(t==="dark"){paint("dark");return;}var mq=window.matchMedia("(prefers-color-scheme: dark)");var sync=function(){paint(mq.matches?"dark":"light");};sync();if(mq.addEventListener)mq.addEventListener("change",sync);}catch(e){document.documentElement.classList.add("light");document.documentElement.dataset.theme="light";document.documentElement.dataset.palette="sakura";}})();`;

let detachSystemListener: (() => void) | null = null;

function paintThemeClass(mode: "light" | "dark"): void {
  const doc = document.documentElement;
  doc.classList.remove("light", "dark");
  doc.classList.add(mode);
  doc.dataset.theme = mode;
}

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
    paintThemeClass("light");
    return;
  }
  const sync = () => paintThemeClass(media.matches ? "dark" : "light");
  sync();
  const onChange = () => sync();
  media.addEventListener?.("change", onChange);
  detachSystemListener = () => media.removeEventListener?.("change", onChange);
}

export function applyPalette(palette: ColorPalette): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.palette = palette;
}

export function readStoredTheme(): Theme {
  if (typeof window === "undefined") return "light";
  try {
    return normalizeTheme(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return "light";
  }
}

export function storeTheme(theme: Theme): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage unavailable
  }
}

export function readStoredPalette(): ColorPalette {
  if (typeof window === "undefined") return "sakura";
  try {
    return normalizePalette(window.localStorage.getItem(PALETTE_STORAGE_KEY));
  } catch {
    return "sakura";
  }
}

export function storePalette(palette: ColorPalette): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PALETTE_STORAGE_KEY, palette);
  } catch {
    // Storage unavailable
  }
}
