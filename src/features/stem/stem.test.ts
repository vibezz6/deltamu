import { describe, it, expect } from "vitest";
import { nextSchedule, intervalDaysForStreak, MASTERY_STREAK, inferMistakeType } from "@/features/stem/srs";
import { summarizeCalibration, calibrationMessage } from "@/features/stem/calibration";
import { repsActionState } from "@/features/stem/repsFlow";
import { getSampleLessonBySlug, getLessonsForFocus } from "@/features/stem/sampleLessons";

describe("srs (expanding ladder)", () => {
  it("expands the interval on each correct recall: 1 → 3 → 7 → 16", () => {
    expect(intervalDaysForStreak(0)).toBe(1);
    expect(intervalDaysForStreak(1)).toBe(3);
    expect(intervalDaysForStreak(2)).toBe(7);
    expect(intervalDaysForStreak(3)).toBe(16);
    expect(intervalDaysForStreak(99)).toBe(16); // clamped
  });

  it("a miss resets the streak to the shortest interval (due tomorrow)", () => {
    const now = 1_000_000_000_000;
    const s = nextSchedule(2, false, now);
    expect(s.streak).toBe(0);
    expect(s.intervalDays).toBe(1);
    expect(s.dueAt).toBe(now + 24 * 60 * 60 * 1000);
    expect(s.mastered).toBe(false);
  });

  it("four correct spaced recalls master an item", () => {
    let streak = 0;
    for (let i = 0; i < MASTERY_STREAK; i++) streak = nextSchedule(streak, true).streak;
    expect(nextSchedule(MASTERY_STREAK - 1, true).mastered).toBe(true);
    expect(streak).toBe(MASTERY_STREAK);
  });

  it("classifies sign/absolute-value misses as attention errors", () => {
    expect(inferMistakeType("absolute value sign")).toBe("attention");
    expect(inferMistakeType(undefined)).toBe("calculation");
  });
});

describe("calibration", () => {
  it("flags sure-but-wrong as overconfident", () => {
    const s = summarizeCalibration([
      { confidence: "sure", correct: false },
      { confidence: "sure", correct: false },
    ]);
    expect(s.verdict).toBe("overconfident");
    expect(calibrationMessage(s)).toMatch(/overconfidence/i);
  });

  it("reads all-sure-correct as well-calibrated", () => {
    const s = summarizeCalibration([
      { confidence: "sure", correct: true },
      { confidence: "sure", correct: true },
    ]);
    expect(s.verdict).toBe("well-calibrated");
    expect(s.sureAccuracy).toBe(100);
  });
});

describe("repsFlow", () => {
  it("never offers a disabled dead-end on the last graded rep", () => {
    const cta = repsActionState({ index: 1, total: 2, currentGraded: true, gradedCount: 2 });
    expect(cta.kind).toBe("continue");
    expect(cta.enabled).toBe(true);
  });

  it("forces a self-grade before advancing", () => {
    const cta = repsActionState({ index: 0, total: 2, currentGraded: false, gradedCount: 0 });
    expect(cta.enabled).toBe(false);
    expect(cta.reason).toMatch(/self-grade/i);
  });
});

describe("sampleLessons", () => {
  it("maps the canonical lesson to the seeded slug with a sealed-size quiz", () => {
    const lesson = getSampleLessonBySlug("integers-absolute-value");
    expect(lesson).not.toBeNull();
    expect(lesson?.focus).toBe("math");
    expect(lesson?.quiz.length).toBeLessThanOrEqual(6); // sealed Prove It
    expect(getLessonsForFocus("math").length).toBeGreaterThanOrEqual(3);
  });
});
