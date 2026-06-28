import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { V2_ACHIEVEMENTS } from "@/lib/migrate-v1";
import {
  checkAchievements,
  hasSeen,
  invalidateAchievementsCache,
  markSeen,
} from "@/stores/achievements";

function mockLocalStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k) => map.get(k) ?? null,
    key: (i) => [...map.keys()][i] ?? null,
    removeItem: (k) => map.delete(k),
    setItem: (k, v) => map.set(k, v),
  };
}

describe("achievements", () => {
  let storage: Storage;

  beforeEach(() => {
    storage = mockLocalStorage();
    vi.stubGlobal("localStorage", storage);
    invalidateAchievementsCache();
  });

  afterEach(() => {
    invalidateAchievementsCache();
    vi.unstubAllGlobals();
  });

  it("treats corrupt achievements array as unseen and can recover on markSeen", () => {
    storage.setItem(V2_ACHIEVEMENTS, "[1,2,3]");
    invalidateAchievementsCache();

    expect(hasSeen("first_lesson")).toBe(false);
    expect(() =>
      checkAchievements({
        completedNodes: 1,
        streakCurrent: 0,
        level: 1,
        totalStudyMinutes: 0,
      }),
    ).not.toThrow();

    markSeen("first_lesson");
    expect(hasSeen("first_lesson")).toBe(true);
    expect(JSON.parse(storage.getItem(V2_ACHIEVEMENTS)!)).toEqual(
      expect.arrayContaining(["first_lesson"]),
    );
  });

  it("falls back to empty seen list when achievements JSON is unparseable", () => {
    storage.setItem(V2_ACHIEVEMENTS, "{not-json");
    invalidateAchievementsCache();

    expect(hasSeen("first_lesson")).toBe(false);
    markSeen("first_lesson");
    expect(hasSeen("first_lesson")).toBe(true);
  });
});
