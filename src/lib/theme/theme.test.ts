// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  THEME_INIT_SCRIPT,
  THEME_STORAGE_KEY,
  applyThemeClass,
  normalizeTheme,
  readStoredTheme,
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
    vi.unstubAllGlobals();
  });

  it("defaults a missing choice to dark and keeps an explicit system choice", () => {
    installStorage();
    expect(normalizeTheme(null)).toBe("dark");
    expect(normalizeTheme(undefined)).toBe("dark");
    expect(normalizeTheme("")).toBe("dark");
    expect(normalizeTheme("nope")).toBe("dark");
    expect(normalizeTheme("system")).toBe("system");
    expect(normalizeTheme("light")).toBe("light");
    expect(readStoredTheme()).toBe("dark");
  });

  it("paints light, dark, and the OS preference onto the document element", () => {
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
    const notify = listener as ((event: MediaQueryListEvent) => void) | null;
    if (notify) notify({ matches: true } as MediaQueryListEvent);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.classList.contains("light")).toBe(false);

    expect(THEME_INIT_SCRIPT).toContain("prefers-color-scheme: dark");
    expect(THEME_INIT_SCRIPT).toContain('t="dark"');
  });

  it("persists system instead of clearing storage", () => {
    installStorage();
    storeTheme("system");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("system");
    expect(readStoredTheme()).toBe("system");
    storeTheme("dark");
    expect(readStoredTheme()).toBe("dark");
  });
});
