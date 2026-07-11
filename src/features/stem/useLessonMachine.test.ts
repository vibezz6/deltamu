// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { renderHook, act, cleanup } from "@testing-library/react";
import { useLessonMachine } from "@/features/stem/useLessonMachine";
import type { PureLesson } from "@/features/stem/sampleLessons";

afterEach(cleanup);

const lesson: PureLesson = {
  id: "t1",
  slug: "t1",
  focus: "math",
  title: "Test Lesson",
  hook: "hook",
  concept: "the idea",
  workedExamples: [{ problem: "1 + 1", solution: "2", explanation: "add" }],
  tryIt: ["try one"],
  practice: ["p1", "p2"],
  pitfalls: ["a trap"],
  reflectPrompt: "reflect on this.",
  quiz: [
    { q: "Q0 (quick check)", options: ["a", "b"], correct: 0, explain: "" },
    { q: "Q1", options: ["a", "b"], correct: 1, explain: "" },
  ],
};

const setup = () => renderHook(() => useLessonMachine({ lesson }));

describe("useLessonMachine", () => {
  it("starts at step 1 with a clean slate", () => {
    const { result } = setup();
    expect(result.current.currentStep).toBe(1);
    expect(result.current.attempts).toBe(0);
    expect(result.current.correct).toBe(0);
    expect(result.current.canFinish).toBe(false);
  });

  it("resumes a completed lesson at Lock-in (step 6)", () => {
    const { result } = renderHook(() => useLessonMachine({ lesson, isCompleted: true }));
    expect(result.current.currentStep).toBe(6);
  });

  it("records one attempt per Reps self-report and LOCKS it (WI-1)", () => {
    const { result } = setup();
    act(() => result.current.checkPractice(false));
    expect(result.current.attempts).toBe(1);
    expect(result.current.correct).toBe(0);
    expect(result.current.mistakes.length).toBe(1);
    // a second verdict on the same rep is a no-op — the verdict is locked
    act(() => result.current.checkPractice(true));
    expect(result.current.attempts).toBe(1);
    expect(result.current.correct).toBe(0);
  });

  it("counts a correct Reps verdict, no mistake noted", () => {
    const { result } = setup();
    act(() => result.current.checkPractice(true));
    expect(result.current.attempts).toBe(1);
    expect(result.current.correct).toBe(1);
    expect(result.current.mistakes.length).toBe(0);
  });

  it("won't advance past an unsatisfied gate", () => {
    const { result } = setup();
    act(() => result.current.advanceTo(2));
    expect(result.current.currentStep).toBe(1);
  });

  it("never advances beyond TOTAL_STEPS (would strand Lock-in)", () => {
    const { result } = setup();
    act(() => result.current.advanceTo(999));
    expect(result.current.currentStep).toBe(1);
  });

  it("advances from Prove-it to Lock-in (step 6) once all quiz answered", () => {
    // Regression: the 7→6-step refactor turned the phantom-step guard
    // (s >= TOTAL_STEPS) into a live block on Lock-in itself, so the
    // "Continue to Lock it in" action (and rail/keyboard jumps) silently
    // no-opped and a session could never finish.
    const { result } = setup();
    act(() => result.current.setCurrentStep(5));
    act(() => result.current.setQuizConfidence({ 0: "sure", 1: "sure" }));
    act(() => result.current.handleQuizAnswer(0, 0));
    act(() => result.current.checkQuizQuestion(0));
    act(() => result.current.handleQuizAnswer(1, 1));
    act(() => result.current.checkQuizQuestion(1));
    expect(result.current.allQuizDone).toBe(true);
    act(() => result.current.advanceTo(6));
    expect(result.current.currentStep).toBe(6);
    expect(result.current.canFinish).toBe(false); // still needs a reflection jot
    act(() => result.current.handleJotChange("what stuck: absolute value is distance"));
    expect(result.current.canFinish).toBe(true);
  });

  it("Prove-It: confidence + answer + lock reveals and scores it", () => {
    const { result } = setup();
    act(() => result.current.setQuizConfidence({ 1: "sure" }));
    act(() => result.current.handleQuizAnswer(1, 1)); // correct is index 1
    act(() => result.current.checkQuizQuestion(1));
    expect(result.current.quizRevealed[1]).toBe(true);
    expect(result.current.attempts).toBe(1);
    expect(result.current.correct).toBe(1);
  });

  it("a locked Prove-It answer cannot be changed", () => {
    const { result } = setup();
    act(() => result.current.setQuizConfidence({ 1: "sure" }));
    act(() => result.current.handleQuizAnswer(1, 1));
    act(() => result.current.checkQuizQuestion(1));
    // try to change the answer after reveal — ignored
    act(() => result.current.handleQuizAnswer(1, 0));
    expect(result.current.quizSingle[1]).toBe(1);
  });

  it("Guided self-report locks to one verdict too", () => {
    const { result } = setup();
    act(() => result.current.markGuided(0, false));
    expect(result.current.attempts).toBe(1);
    act(() => result.current.markGuided(0, true));
    expect(result.current.attempts).toBe(1);
  });

  it("buildCompletion maps a revealed correct Prove-It answer (no review needed)", () => {
    const { result } = setup();
    act(() => result.current.setQuizConfidence({ 1: "think" }));
    act(() => result.current.handleQuizAnswer(1, 1));
    act(() => result.current.checkQuizQuestion(1));
    const a = result.current.buildCompletion().attempts.find((x) => x.proveItIndex === 1);
    expect(a).toBeDefined();
    expect(a!.isCorrect).toBe(true);
    expect(a!.understood).toBeNull();
    expect(a!.confidence).toBe("think");
  });

  it("buildCompletion carries the Lock-in verdict for a missed answer", () => {
    const { result } = setup();
    act(() => result.current.setQuizConfidence({ 1: "sure" }));
    act(() => result.current.handleQuizAnswer(1, 0));
    act(() => result.current.checkQuizQuestion(1));
    act(() => result.current.markUnderstanding(1, true));
    const a = result.current.buildCompletion().attempts.find((x) => x.proveItIndex === 1)!;
    expect(a.isCorrect).toBe(false);
    expect(a.understood).toBe(true);
  });

  it("re-drills a You-try miss in Reps (mistake-memory)", () => {
    const { result } = setup();
    // With no misses yet, Reps is just the authored practice reps.
    expect(result.current.repsSource).toHaveLength(2);
    // Missing a You-try item queues it as the first thing Reps re-drills.
    act(() => result.current.handleTrySelfReport(0, false));
    expect(result.current.repsSource.length).toBe(3);
  });

  it("checkQuizQuestion feeds the confidence-calibration log", () => {
    const { result } = setup();
    act(() => result.current.setQuizConfidence({ 1: "sure" }));
    act(() => result.current.handleQuizAnswer(1, 1));
    act(() => result.current.checkQuizQuestion(1));
    expect(result.current.calibration).toEqual([{ confidence: "sure", correct: true }]);
  });

  it("buildStats reports the Prove-It score", () => {
    const { result } = setup();
    act(() => result.current.setQuizConfidence({ 1: "sure" }));
    act(() => result.current.handleQuizAnswer(1, 1));
    act(() => result.current.checkQuizQuestion(1));
    const stats = result.current.buildStats();
    expect(stats.quizScore).toBe(1);
    expect(stats.quizTotal).toBe(2);
  });

  it("QC miss records a lesson-specific mistake note (not a hardcoded concept)", () => {
    const { result } = setup();
    act(() => result.current.setQcConfidence("think"));
    // wrong option for correct: 0
    act(() => result.current.handleQuickCheck(1));
    expect(result.current.mistakes.some((m) => m.includes("Q0 (quick check)"))).toBe(true);
    expect(result.current.mistakes.some((m) => m === "Absolute value")).toBe(false);
  });

  it("Reps next-action remaining count uses repsSource, not practice.length", () => {
    const { result } = setup();
    // Jump past gates for this pure remaining-count assertion.
    act(() => result.current.setCurrentStep(4));
    // practice has 2 items → repsSource length 2 with no misses
    expect(result.current.repsSource).toHaveLength(2);
    expect(result.current.nextAction.enabled).toBe(false);
    expect(result.current.nextAction.label).toMatch(/2 more reps/);
  });
});
