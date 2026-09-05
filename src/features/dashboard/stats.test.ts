import { describe, expect, it } from "vitest";
import {
  continueVerb,
  formatDuration,
  lastNDayKeys,
  studyStreak,
  studyStreakLabel,
} from "./stats";

describe("formatDuration", () => {
  it("renders zero and sub-minute as 0m (never inflates effort)", () => {
    expect(formatDuration(0)).toBe("0m");
    expect(formatDuration(45)).toBe("0m");
  });

  it("renders whole minutes under an hour", () => {
    expect(formatDuration(60)).toBe("1m");
    expect(formatDuration(90)).toBe("1m");
    expect(formatDuration(59 * 60)).toBe("59m");
  });

  it("renders hours, dropping a zero minute remainder", () => {
    expect(formatDuration(3600)).toBe("1h");
    expect(formatDuration(2 * 3600)).toBe("2h");
  });

  it("renders hours + minutes together", () => {
    expect(formatDuration(2 * 3600 + 15 * 60)).toBe("2h 15m");
    expect(formatDuration(3600 + 60)).toBe("1h 1m");
  });

  it("treats negative / non-finite input as zero", () => {
    expect(formatDuration(-100)).toBe("0m");
    expect(formatDuration(Number.NaN)).toBe("0m");
    expect(formatDuration(Number.POSITIVE_INFINITY)).toBe("0m");
  });
});

describe("lastNDayKeys", () => {
  it("returns n keys, most-recent first, anchored on the reference", () => {
    expect(lastNDayKeys("2026-06-28", 3)).toEqual([
      "2026-06-28",
      "2026-06-27",
      "2026-06-26",
    ]);
  });

  it("crosses a month boundary correctly", () => {
    expect(lastNDayKeys("2026-07-01", 2)).toEqual(["2026-07-01", "2026-06-30"]);
  });
});

describe("studyStreak", () => {
  const today = "2026-06-28";

  it("counts studied days within the window", () => {
    const days = ["2026-06-28", "2026-06-27", "2026-06-25"];
    const streak = studyStreak(days, today, 7);
    expect(streak.windowDays).toBe(7);
    expect(streak.studiedCount).toBe(3);
  });

  it("ignores studied days outside the window", () => {
    const days = ["2026-06-28", "2026-06-10"];
    expect(studyStreak(days, today, 7).studiedCount).toBe(1);
  });

  it("computes a consecutive streak ending today", () => {
    const days = ["2026-06-28", "2026-06-27", "2026-06-26", "2026-06-24"];
    expect(studyStreak(days, today).currentStreak).toBe(3);
  });

  it("forgives a not-yet-studied today (streak may end yesterday)", () => {
    const days = ["2026-06-27", "2026-06-26"];
    expect(studyStreak(days, today).currentStreak).toBe(2);
  });

  it("breaks the streak after two missed days", () => {
    const days = ["2026-06-26", "2026-06-25"];
    expect(studyStreak(days, today).currentStreak).toBe(0);
  });

  it("handles an empty history", () => {
    expect(studyStreak([], today)).toEqual({
      windowDays: 7,
      studiedCount: 0,
      currentStreak: 0,
    });
  });

  it("accepts a Set as well as an array", () => {
    const set = new Set(["2026-06-28", "2026-06-27"]);
    expect(studyStreak(set, today).studiedCount).toBe(2);
  });
});

describe("studyStreakLabel", () => {
  it("offers a gentle fresh-start line at zero", () => {
    expect(
      studyStreakLabel({ windowDays: 7, studiedCount: 0, currentStreak: 0 }),
    ).toBe("No sessions in the last 7 days — a fresh start whenever you like");
  });

  it("reads quietly for a partial week", () => {
    expect(
      studyStreakLabel({ windowDays: 7, studiedCount: 3, currentStreak: 2 }),
    ).toBe("Studied 3 of the last 7 days");
  });

  it("acknowledges a full window without gamifying it", () => {
    expect(
      studyStreakLabel({ windowDays: 7, studiedCount: 7, currentStreak: 7 }),
    ).toBe("Studied every one of the last 7 days");
  });
});

describe("continueVerb", () => {
  it("maps each framing to a calm verb", () => {
    expect(continueVerb("resume")).toBe("Resume");
    expect(continueVerb("next")).toBe("Continue");
    expect(continueVerb("start")).toBe("Start");
    expect(continueVerb("review")).toBe("Review");
  });
});
