import { describe, it, expect } from "vitest";
import { missKey, dedupeMiss, isLocked } from "@/features/stem/selfReport";
import type { PracticeItem } from "@/features/stem/sampleLessons";

describe("selfReport.missKey", () => {
  it("keys an object item by its trimmed, lowercased prompt", () => {
    expect(missKey({ prompt: "  Simplify -3 + 5  " })).toBe("simplify -3 + 5");
  });

  it("keys a plain-string item the same way", () => {
    expect(missKey("Simplify -3 + 5")).toBe("simplify -3 + 5");
  });

  it("treats string and object forms with the same prompt as equal", () => {
    expect(missKey("|x| = 4")).toBe(missKey({ prompt: "|x| = 4", solution: "x = ±4" }));
  });
});

describe("selfReport.dedupeMiss", () => {
  it("appends a genuinely new miss", () => {
    expect(dedupeMiss([], { prompt: "a" })).toHaveLength(1);
  });

  it("does not append a duplicate, and returns the SAME reference", () => {
    const items: PracticeItem[] = [{ prompt: "a" }];
    const out = dedupeMiss(items, { prompt: "a" });
    expect(out).toBe(items); // identity preserved → React state setter skips a needless update
    expect(out).toHaveLength(1);
  });

  it("dedupes across string/object forms and case/whitespace", () => {
    const items: PracticeItem[] = ["A problem"];
    expect(dedupeMiss(items, { prompt: "  a problem " })).toHaveLength(1);
  });

  it("queues a repeatedly-missed item at most once (the WI-1 bug)", () => {
    let queue: PracticeItem[] = [];
    for (let i = 0; i < 5; i++) queue = dedupeMiss(queue, { prompt: "repeat me" });
    expect(queue).toHaveLength(1);
  });
});

describe("selfReport.isLocked", () => {
  it("is false before any verdict, true once one exists", () => {
    const store: Record<number, { correct: boolean }> = {};
    expect(isLocked(store, 0)).toBe(false);
    store[0] = { correct: false };
    expect(isLocked(store, 0)).toBe(true);
  });

  it("locks each index independently", () => {
    const store: Record<number, { correct: boolean }> = { 1: { correct: true } };
    expect(isLocked(store, 0)).toBe(false);
    expect(isLocked(store, 1)).toBe(true);
  });

  it("models the handler guard: N reports record exactly one, first verdict wins", () => {
    const store: Record<number, { correct: boolean }> = {};
    let recorded = 0;
    const report = (i: number, ok: boolean) => {
      if (isLocked(store, i)) return; // mirrors markGuided / handleTrySelfReport / checkPractice
      store[i] = { correct: ok };
      recorded += 1;
    };
    report(0, false);
    report(0, true); // ignored
    report(0, false); // ignored
    expect(recorded).toBe(1);
    expect(store[0]).toEqual({ correct: false }); // not changeable (owner-approved default)
  });
});
