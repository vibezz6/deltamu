import { describe, it, expect, afterEach } from "vitest";
import { dwellMs, isFastDwell } from "@/features/stem/dwell";

// dwell only reads window.localStorage.getItem; jsdom's localStorage is
// unreliable in this setup, so stub a minimal window in node. Covers all three
// branches: no flag, flag set, and SSR (no window at all).
type StubWindow = { localStorage: { getItem: (k: string) => string | null } };
const globalRef = globalThis as unknown as { window?: StubWindow };
const setWindow = (getItem: (k: string) => string | null) => {
  globalRef.window = { localStorage: { getItem } };
};

afterEach(() => {
  delete globalRef.window;
});

describe("dwell", () => {
  it("uses the real delay (seconds × 1000) with no fast-dwell flag", () => {
    setWindow(() => null);
    expect(isFastDwell()).toBe(false);
    expect(dwellMs(5)).toBe(5000);
    expect(dwellMs(8)).toBe(8000);
  });

  it("collapses to ~0 under the e2e fast-dwell flag", () => {
    setWindow((k) => (k === "simplework_e2e_fastdwell" ? "1" : null));
    expect(isFastDwell()).toBe(true);
    expect(dwellMs(12)).toBe(10);
  });

  it("still honors the legacy learnv2 fastdwell key", () => {
    setWindow((k) => (k === "learnv2_e2e_fastdwell" ? "1" : null));
    expect(isFastDwell()).toBe(true);
    expect(dwellMs(8)).toBe(10);
  });

  it("is SSR-safe: with no window it never throws and uses the real delay", () => {
    delete globalRef.window;
    expect(isFastDwell()).toBe(false);
    expect(dwellMs(8)).toBe(8000);
  });
});
