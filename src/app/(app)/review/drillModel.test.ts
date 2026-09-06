import { describe, it, expect } from "vitest";
import { isPrepMiss, prepDueItems, problemAnswerText } from "./drillModel";

/**
 * problemAnswerText — turns a seeded problem's choices + answer JSON into the
 * human-readable correct answer the review drill reveals for self-checking. It
 * must be total (never throw) across the shapes the seed uses and a few odd ones.
 */
describe("problemAnswerText", () => {
  it("resolves a multiple-choice answer via correct_index into choices", () => {
    expect(
      problemAnswerText(["Option A", "Option B", "Option C", "Option D"], { correct_index: 1 }),
    ).toBe("Option B");
    expect(problemAnswerText(["-9", "9", "0", "18"], { correct_index: 1 })).toBe("9");
  });

  it("stringifies numeric / boolean choices selected by index", () => {
    expect(problemAnswerText([1, 2, 3], { correct_index: 0 })).toBe("1");
    expect(problemAnswerText([true, false], { correct_index: 1 })).toBe("false");
  });

  it("renders a numeric answer from { value }", () => {
    expect(problemAnswerText(null, { value: 42 })).toBe("42");
    expect(problemAnswerText(null, { value: 0 })).toBe("0");
    expect(problemAnswerText(null, { value: "3.5" })).toBe("3.5");
  });

  it("renders a short answer from { text }", () => {
    expect(problemAnswerText(null, { text: "distance from zero" })).toBe("distance from zero");
  });

  it("accepts bare primitive answers", () => {
    expect(problemAnswerText(null, "x = 4")).toBe("x = 4");
    expect(problemAnswerText(null, 7)).toBe("7");
    expect(problemAnswerText(null, true)).toBe("True");
    expect(problemAnswerText(null, false)).toBe("False");
  });

  it("returns null when there is nothing sensible to show", () => {
    expect(problemAnswerText(null, null)).toBeNull();
    expect(problemAnswerText(["A", "B"], {})).toBeNull();
    expect(problemAnswerText(null, { value: null })).toBeNull();
    expect(problemAnswerText(null, "   ")).toBeNull();
  });

  it("returns null when correct_index is out of range or choices are missing", () => {
    expect(problemAnswerText(["A", "B"], { correct_index: 9 })).toBeNull();
    expect(problemAnswerText(null, { correct_index: 0 })).toBeNull();
  });

  it("never throws on unexpected shapes", () => {
    expect(() => problemAnswerText({ not: "an array" }, ["weird"])).not.toThrow();
    expect(problemAnswerText({ not: "an array" }, ["weird"])).toBeNull();
  });
});

describe("prepDueItems", () => {
  it("keeps Track A misses, drops legacy catalog items", () => {
    const base = {
      lessonTitle: "t",
      prompt: "p",
      choices: ["a", "b"],
      correct: 0,
      explain: "e",
      dueAt: 0,
      streak: 0,
      intervalDays: 1,
    };
    const items = [
      { ...base, id: "1", slug: "prep-whole-numbers" },
      { ...base, id: "2", slug: "integers-absolute-value" },
      { ...base, id: "3", slug: "prep-ratio-rate" },
    ];
    expect(items.filter(isPrepMiss).map((i) => i.id)).toEqual(["1", "3"]);
    expect(prepDueItems(items).map((i) => i.id)).toEqual(["1", "3"]);
  });
});
