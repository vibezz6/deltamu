import { describe, it, expect } from "vitest";
import {
  nextSchedule,
  nextScheduleAfterMiss,
  MASTERY_STREAK,
  INTERVAL_DAYS,
  mistakeTypeLabel,
  nextFocusLabel,
} from "@/features/stem/srs";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * WI-3 verdict loop — the "Understood / Still shaky" verdict feeds nextSchedule,
 * which is the single source of truth for where a missed concept lands on the
 * expanding ladder. These tests pin the exact behaviour the persistence layer
 * and the /review drill both rely on.
 */
describe("nextSchedule — WI-3 Understood / Still-shaky progression", () => {
  const now = 1_700_000_000_000;

  it('"Still shaky" resets the streak to 0 and is due tomorrow', () => {
    // Even from a long prior streak, a shaky verdict drops back to the floor.
    for (const prior of [0, 1, 2, 3]) {
      const s = nextSchedule(prior, false, now);
      expect(s.streak).toBe(0);
      expect(s.intervalDays).toBe(1);
      expect(s.dueAt).toBe(now + DAY_MS);
      expect(s.mastered).toBe(false);
    }
  });

  it('"Understood" advances the streak and pushes the interval out', () => {
    // A freshly-missed-but-understood item: streak 0 → 1, due in 3 days (not 1).
    const first = nextSchedule(0, true, now);
    expect(first.streak).toBe(1);
    expect(first.intervalDays).toBe(INTERVAL_DAYS[1]); // 3
    expect(first.dueAt).toBe(now + 3 * DAY_MS);
    expect(first.mastered).toBe(false);

    // Each subsequent "Understood" pushes further along the ladder.
    expect(nextSchedule(1, true, now).intervalDays).toBe(INTERVAL_DAYS[2]); // 7
    expect(nextSchedule(2, true, now).intervalDays).toBe(INTERVAL_DAYS[3]); // 16
  });

  it("four 'Understood' recalls in a row master the item (it leaves the queue)", () => {
    let streak = 0;
    let mastered = false;
    for (let i = 0; i < MASTERY_STREAK; i++) {
      const s = nextSchedule(streak, true, now);
      streak = s.streak;
      mastered = s.mastered;
    }
    expect(streak).toBe(MASTERY_STREAK);
    expect(mastered).toBe(true);
    // The step that crosses the threshold is the one that masters it.
    expect(nextSchedule(MASTERY_STREAK - 1, true, now).mastered).toBe(true);
    expect(nextSchedule(MASTERY_STREAK - 2, true, now).mastered).toBe(false);
  });

  it("a shaky verdict after near-mastery is never mastered (it resets)", () => {
    const s = nextSchedule(MASTERY_STREAK - 1, false, now);
    expect(s.streak).toBe(0);
    expect(s.mastered).toBe(false);
    expect(s.intervalDays).toBe(1);
  });

  it("models the full Understood-then-slip-then-recover arc", () => {
    // miss (scheduled false at completion would be shaky), but here the learner
    // says Understood twice, slips once, then recovers — the streak tracks it.
    let s = nextSchedule(0, true, now); // 1
    s = nextSchedule(s.streak, true, now); // 2
    expect(s.streak).toBe(2);
    s = nextSchedule(s.streak, false, now); // slip → 0, due tomorrow
    expect(s.streak).toBe(0);
    expect(s.intervalDays).toBe(1);
    s = nextSchedule(s.streak, true, now); // recover → 1
    expect(s.streak).toBe(1);
  });
});

describe("nextScheduleAfterMiss — a miss can never master an item", () => {
  const now = 1_700_000_000_000;

  it("matches nextSchedule below the mastery threshold", () => {
    expect(nextScheduleAfterMiss(0, true, now)).toEqual(nextSchedule(0, true, now));
    expect(nextScheduleAfterMiss(1, true, now)).toEqual(nextSchedule(1, true, now));
    expect(nextScheduleAfterMiss(2, false, now)).toEqual(nextSchedule(2, false, now));
  });

  it("clamps at the top of the ladder instead of mastering out", () => {
    // Regression: at prior streak 3, a miss + "Got it now" used to return
    // mastered=true — and the persistence layer then DELETED the review item.
    // An item could leave the queue forever without one correct recall.
    const s = nextScheduleAfterMiss(MASTERY_STREAK - 1, true, now);
    expect(s.mastered).toBe(false);
    expect(s.streak).toBe(MASTERY_STREAK - 1);
    expect(s.intervalDays).toBe(INTERVAL_DAYS[INTERVAL_DAYS.length - 1]); // 16
    expect(s.dueAt).toBe(now + 16 * DAY_MS);
  });

  it('"Still shaky" still resets to due-tomorrow', () => {
    const s = nextScheduleAfterMiss(MASTERY_STREAK - 1, false, now);
    expect(s.streak).toBe(0);
    expect(s.intervalDays).toBe(1);
    expect(s.mastered).toBe(false);
  });
});

describe("mistakeTypeLabel", () => {
  it("maps known mistake types to calm, friendly phrases", () => {
    expect(mistakeTypeLabel("attention")).toBe("watch the signs");
    expect(mistakeTypeLabel("calculation")).toBe("work step by step");
    expect(mistakeTypeLabel("conceptual")).toBe("revisit the core idea");
    expect(mistakeTypeLabel("misunderstanding")).toBe("read each question twice");
    expect(mistakeTypeLabel("time-management")).toBe("ease the pace");
  });

  it("returns null for unknown / absent types (render nothing, never a raw enum)", () => {
    expect(mistakeTypeLabel(null)).toBeNull();
    expect(mistakeTypeLabel(undefined)).toBeNull();
    expect(mistakeTypeLabel("")).toBeNull();
    expect(mistakeTypeLabel("something-else")).toBeNull();
  });
});

describe("nextFocusLabel — the single 'what to work on next' line", () => {
  it("is null when there is nothing worth surfacing", () => {
    expect(nextFocusLabel(null)).toBeNull();
    expect(nextFocusLabel({ dueCount: 0, dominantMistake: null })).toBeNull();
  });

  it("names a specific topic when one is known", () => {
    expect(
      nextFocusLabel({ dueCount: 3, dominantMistake: "attention", topic: "Integers & Absolute Value" }),
    ).toBe("Next: revisit Integers & Absolute Value — watch the signs.");
  });

  it("falls back to a calm count when no topic is named (singular / plural)", () => {
    expect(nextFocusLabel({ dueCount: 1, dominantMistake: null })).toBe(
      "Next: 1 thing worth a second look.",
    );
    expect(nextFocusLabel({ dueCount: 2, dominantMistake: "calculation" })).toBe(
      "Next: 2 things worth a second look — work step by step.",
    );
  });

  it("ignores a blank topic and uses the count form", () => {
    expect(nextFocusLabel({ dueCount: 2, dominantMistake: null, topic: "   " })).toBe(
      "Next: 2 things worth a second look.",
    );
  });

  it("nudges on a recent slip even when nothing is due yet", () => {
    expect(nextFocusLabel({ dueCount: 0, dominantMistake: "attention" })).toBe(
      "Next: watch the signs on your next pass.",
    );
  });
});
