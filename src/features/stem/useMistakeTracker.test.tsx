// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import {
  useMistakeTracker,
  type Mistake,
  type MistakeType,
} from "@/features/stem/useMistakeTracker";

type RecArg = Omit<Mistake, "id" | "timestamp" | "resolved">;

const rec = (over: Partial<RecArg> = {}): RecArg => ({
  sectionId: "step-2",
  sectionType: "Guided",
  questionId: "q1",
  type: "attention",
  userAnswer: "",
  correctAnswer: "",
  context: "sign slip",
  attempts: 1,
  ...over,
});

describe("useMistakeTracker", () => {
  it("starts empty with a zero-count default common type", () => {
    const { result } = renderHook(() => useMistakeTracker());
    expect(result.current.mistakes).toEqual([]);
    expect(result.current.getMostCommonMistakeType()).toEqual({ type: "conceptual", count: 0 });
  });

  it("records a mistake and bumps its pattern count", () => {
    const { result } = renderHook(() => useMistakeTracker());
    act(() => {
      result.current.recordMistake(rec({ type: "calculation" }));
    });
    expect(result.current.mistakes).toHaveLength(1);
    expect(result.current.patterns.calculation.count).toBe(1);
  });

  it("reports the most common mistake type", () => {
    const { result } = renderHook(() => useMistakeTracker());
    act(() => {
      result.current.recordMistake(rec({ type: "attention" }));
      result.current.recordMistake(rec({ type: "attention" }));
      result.current.recordMistake(rec({ type: "calculation" }));
    });
    expect(result.current.getMostCommonMistakeType()).toEqual({ type: "attention", count: 2 });
  });

  it("filters by section and by type", () => {
    const { result } = renderHook(() => useMistakeTracker());
    act(() => {
      result.current.recordMistake(rec({ sectionId: "step-2", type: "attention" }));
      result.current.recordMistake(rec({ sectionId: "step-3", type: "calculation" }));
    });
    expect(result.current.getMistakesForSection("step-2")).toHaveLength(1);
    expect(result.current.getMistakesForSection("step-3")).toHaveLength(1);
    expect(result.current.getMistakesByType("calculation" as MistakeType)).toHaveLength(1);
  });

  it("resolves a mistake by id", () => {
    const { result } = renderHook(() => useMistakeTracker());
    let id = "";
    act(() => {
      id = result.current.recordMistake(rec()).id;
    });
    act(() => {
      result.current.resolveMistake(id);
    });
    expect(result.current.mistakes.find((m) => m.id === id)?.resolved).toBe(true);
  });
});
