import { describe, expect, it } from "vitest";
import {
  dayKeyFor,
  emptyRitual,
  markClosed,
  parseRitual,
  readRitual,
  toggleOpenStep,
} from "@/features/prep/ritual";

const NOW = Date.UTC(2026, 8, 6, 12, 0, 0); // 2026-09-06T12:00Z

function memStore(seed: Record<string, string> = {}) {
  const data = new Map(Object.entries(seed));
  return {
    getItem: (key: string) => (data.has(key) ? data.get(key)! : null),
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

describe("open-the-hour ritual", () => {
  it("day keys are UTC dates", () => {
    expect(dayKeyFor(NOW)).toBe("2026-09-06");
  });

  it("resets when the stored day is not today", () => {
    const yesterday = parseRitual(
      { day: "2026-09-05", open: [true, true, true], closed: true },
      "2026-09-06",
    );
    expect(yesterday).toEqual(emptyRitual("2026-09-06"));
  });

  it("keeps today's steps and survives corruption", () => {
    const store = memStore({
      prep_ritual: JSON.stringify({ day: "2026-09-06", open: [true, false, false], closed: false }),
    });
    expect(readRitual(store, NOW).open).toEqual([true, false, false]);
    const bad = memStore({ prep_ritual: "{nope" });
    expect(readRitual(bad, NOW)).toEqual(emptyRitual("2026-09-06"));
  });

  it("toggles a step and closes the hour", () => {
    const store = memStore();
    let state = readRitual(store, NOW);
    state = toggleOpenStep(state, 0, store);
    state = toggleOpenStep(state, 1, store);
    state = toggleOpenStep(state, 2, store);
    expect(state.open).toEqual([true, true, true]);
    state = markClosed(state, store);
    expect(state.closed).toBe(true);
    expect(readRitual(store, NOW).closed).toBe(true);
  });
});
