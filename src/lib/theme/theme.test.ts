// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  PALETTE_STORAGE_KEY,
  THEME_INIT_SCRIPT,
  THEME_STORAGE_KEY,
  applyPalette,
  applyThemeClass,
  normalizePalette,
  normalizeTheme,
  readStoredPalette,
  readStoredTheme,
  storePalette,
  storeTheme,
} from "./theme";

function installStorage(): void {
  const saved = new Map<string, string>();
  const storage: Storage = {
    get length() {
      return saved.size;
    },
    clear() {
      saved.clear();
    },
    getItem(key) {
      return saved.has(key) ? saved.get(key)! : null;
    },
    key(index) {
      return [...saved.keys()][index] ?? null;
    },
    removeItem(key) {
      saved.delete(key);
    },
    setItem(key, value) {
      saved.set(key, value);
    },
  };
  Object.defineProperty(window, "localStorage", { configurable: true, value: storage });
}

describe("theme", () => {
  afterEach(() => {
    document.documentElement.classList.remove("light", "dark");
    delete document.documentElement.dataset.theme;
    delete document.documentElement.dataset.palette;
    vi.unstubAllGlobals();
  });

  it("defaults a missing choice to light and sakura palette, preserving explicit choices", () => {
    installStorage();
    expect(normalizeTheme(null)).toBe("light");
    expect(normalizeTheme(undefined)).toBe("light");
    expect(normalizeTheme("")).toBe("light");
    expect(normalizeTheme("nope")).toBe("light");
    expect(normalizeTheme("system")).toBe("system");
    expect(normalizeTheme("dark")).toBe("dark");
    expect(readStoredTheme()).toBe("light");

    expect(normalizePalette(null)).toBe("sakura");
    expect(normalizePalette("petal")).toBe("petal");
    expect(normalizePalette("peony")).toBe("peony");
    expect(normalizePalette("minimal")).toBe("minimal");
    expect(readStoredPalette()).toBe("sakura");
  });

  it("paints light, dark, palette, and OS preference onto the document element", () => {
    installStorage();
    let listener: ((event: MediaQueryListEvent) => void) | null = null;
    const media = {
      matches: false,
      addEventListener(_name: string, fn: (event: MediaQueryListEvent) => void) {
        listener = fn;
      },
      removeEventListener() {
        listener = null;
      },
    };
    const triggerChange = (matches: boolean) => {
      listener?.({ matches } as MediaQueryListEvent);
    };
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: () => media,
    });

    applyThemeClass("light");
    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    applyThemeClass("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.classList.contains("light")).toBe(false);

    applyThemeClass("system");
    expect(document.documentElement.classList.contains("light")).toBe(true);
    media.matches = true;
    triggerChange(true);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.classList.contains("light")).toBe(false);

    applyPalette("petal");
    expect(document.documentElement.dataset.palette).toBe("petal");
    applyPalette("minimal");
    expect(document.documentElement.dataset.palette).toBe("minimal");

    expect(THEME_INIT_SCRIPT).toContain("prefers-color-scheme: dark");
    expect(THEME_INIT_SCRIPT).toContain('t="light"');
    expect(THEME_INIT_SCRIPT).toContain('p="sakura"');
    expect(THEME_INIT_SCRIPT).toContain('"minimal"');
  });

  it("persists theme and pink palette choices cleanly", () => {
    installStorage();
    storeTheme("system");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("system");
    expect(readStoredTheme()).toBe("system");
    storeTheme("dark");
    expect(readStoredTheme()).toBe("dark");

    storePalette("peony");
    expect(window.localStorage.getItem(PALETTE_STORAGE_KEY)).toBe("peony");
    expect(readStoredPalette()).toBe("peony");

    storePalette("minimal");
    expect(window.localStorage.getItem(PALETTE_STORAGE_KEY)).toBe("minimal");
    expect(readStoredPalette()).toBe("minimal");
  });
});
