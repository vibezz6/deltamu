import { describe, it, expect, beforeEach } from "vitest";
import {
  addStemMistake,
  recordSharpenResult,
  getActiveStemMistakes,
} from "@/lib/stemMistakes";
import { buildSharpenSession, hasSharpenWork } from "@/lib/sharpenSession";

function mockStorage(): Storage {
  let store: Record<string, string> = {};
  return {
    getItem: (k: string) => store[k] ?? null,
    setItem: (k: string, v: string) => {
      store[k] = String(v);
    },
    removeItem: (k: string) => {
      delete store[k];
    },
    clear: () => {
      store = {};
    },
    key: (i: number) => Object.keys(store)[i] ?? null,
    get length() {
      return Object.keys(store).length;
    },
  } as Storage;
}

describe("sharpenSession", () => {
  let s: Storage;
  beforeEach(() => {
    s = mockStorage();
  });

  it("returns nothing when there are no mistakes", () => {
    expect(buildSharpenSession(5, Date.now(), s)).toHaveLength(0);
    expect(hasSharpenWork(s)).toBe(false);
  });

  it("includes due mistakes and caps at max", () => {
    for (let i = 0; i < 8; i++) {
      addStemMistake(
        { lessonId: "l", lessonTitle: "L", focus: "math", step: "Practice", problem: `p${i}`, type: "calculation" },
        s,
      );
    }
    expect(buildSharpenSession(5, Date.now(), s)).toHaveLength(5);
  });

  it("excludes a mistake reviewed within the spacing window, includes after", () => {
    addStemMistake(
      { lessonId: "l", lessonTitle: "L", focus: "math", step: "Practice", problem: "p", type: "calculation" },
      s,
    );
    const id = getActiveStemMistakes(s)[0].id;
    recordSharpenResult(id, false, s); // wrong → streak 0; streak-0 interval = 1 day
    expect(buildSharpenSession(5, Date.now(), s)).toHaveLength(0); // too soon (< 1d)
    const later = Date.now() + 25 * 60 * 60 * 1000; // > 1 day
    expect(buildSharpenSession(5, later, s)).toHaveLength(1); // due again
  });

  it("expands the review interval as the streak grows", () => {
    const DAY = 24 * 60 * 60 * 1000;
    const t0 = 1_700_000_000_000;
    addStemMistake(
      { lessonId: "l", lessonTitle: "L", focus: "math", step: "Practice", problem: "p", type: "calculation" },
      s,
    );
    const id = getActiveStemMistakes(s)[0].id;
    // streak 1 → 3-day interval: not due at +2d, due at +4d.
    recordSharpenResult(id, true, s, t0);
    expect(buildSharpenSession(5, t0 + 2 * DAY, s)).toHaveLength(0);
    expect(buildSharpenSession(5, t0 + 4 * DAY, s)).toHaveLength(1);
    // streak 2 → 7-day interval: not due 5d after the +4d review, due 8d after.
    recordSharpenResult(id, true, s, t0 + 4 * DAY);
    expect(buildSharpenSession(5, t0 + 9 * DAY, s)).toHaveLength(0);
    expect(buildSharpenSession(5, t0 + 12 * DAY, s)).toHaveLength(1);
  });

  it("a repeat miss makes the item due again immediately (clears lastReviewedAt)", () => {
    addStemMistake(
      { lessonId: "l", lessonTitle: "L", focus: "math", step: "Practice", problem: "p", type: "calculation" },
      s,
    );
    const id = getActiveStemMistakes(s)[0].id;
    recordSharpenResult(id, true, s); // streak 1, lastReviewedAt = now → not due (3d interval)
    expect(buildSharpenSession(5, Date.now(), s)).toHaveLength(0);
    // Re-missing the same problem in a lesson must resurface it for Sharpen now.
    addStemMistake(
      { lessonId: "l", lessonTitle: "L", focus: "math", step: "Practice", problem: "p", type: "calculation" },
      s,
    );
    expect(buildSharpenSession(5, Date.now(), s)).toHaveLength(1);
  });

  it("prioritizes conceptual over time-management", () => {
    addStemMistake(
      { lessonId: "l", lessonTitle: "L", focus: "math", step: "Practice", problem: "tm", type: "time-management" },
      s,
    );
    addStemMistake(
      { lessonId: "l", lessonTitle: "L", focus: "math", step: "Practice", problem: "con", type: "conceptual" },
      s,
    );
    const order = buildSharpenSession(5, Date.now(), s).map((m) => m.problem);
    expect(order[0]).toBe("con");
  });

  it("interleaves mistake types so the same type rarely repeats back-to-back", () => {
    // 3 calculation + 1 conceptual: blocked order would be C C C X; interleaved must
    // not start C C C — the conceptual should break up the run.
    for (let i = 0; i < 3; i++) {
      addStemMistake(
        { lessonId: "l", lessonTitle: "L", focus: "math", step: "Practice", problem: `calc${i}`, type: "calculation" },
        s,
      );
    }
    addStemMistake(
      { lessonId: "l", lessonTitle: "L", focus: "math", step: "Practice", problem: "con", type: "conceptual" },
      s,
    );
    const types = buildSharpenSession(5, Date.now(), s).map((m) => m.type);
    // Count adjacent same-type pairs — interleaving should minimize these.
    let adjacentSame = 0;
    for (let i = 1; i < types.length; i++) {
      if (types[i] === types[i - 1]) adjacentSame++;
    }
    // With 3 calc + 1 conceptual the best achievable is 1 adjacent calc pair
    // (C X C C). Blocked order would give 2. Assert we beat blocked.
    expect(adjacentSame).toBeLessThanOrEqual(1);
  });
});

import { interleaveByType } from "@/lib/sharpenSession";

describe("interleaveByType", () => {
  it("separates same-type items where possible", () => {
    const out = interleaveByType([
      { type: "a" }, { type: "a" }, { type: "b" }, { type: "c" },
    ]);
    let adjacentSame = 0;
    for (let i = 1; i < out.length; i++) {
      if (out[i].type === out[i - 1].type) adjacentSame++;
    }
    expect(adjacentSame).toBe(0);
  });

  it("preserves all items", () => {
    const input = [{ type: "a" }, { type: "a" }, { type: "a" }];
    expect(interleaveByType(input)).toHaveLength(3);
  });

  it("handles empty input", () => {
    expect(interleaveByType([])).toEqual([]);
  });
});
