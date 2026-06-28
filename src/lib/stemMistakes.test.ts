import { describe, it, expect, beforeEach } from "vitest";
import {
  addStemMistake,
  recordSharpenResult,
  getActiveStemMistakeCount,
  getActiveStemMistakes,
  getTopStemMistakeType,
  STEM_MISTAKES_KEY,
  type AddStemMistakeInput,
} from "@/lib/stemMistakes";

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

const base: AddStemMistakeInput = {
  lessonId: "stem-math-m1a",
  lessonTitle: "Integers",
  focus: "math",
  step: "Practice",
  problem: "Simplify -3 + 5",
  type: "calculation",
};

describe("stemMistakes", () => {
  let s: Storage;
  beforeEach(() => {
    s = mockStorage();
  });

  it("adds a mistake", () => {
    addStemMistake(base, s);
    expect(getActiveStemMistakeCount(s)).toBe(1);
  });

  it("dedupes the same problem from the same lesson", () => {
    addStemMistake(base, s);
    addStemMistake(base, s);
    expect(getActiveStemMistakeCount(s)).toBe(1);
  });

  it("masters after four correct in a row, removing from active queue", () => {
    addStemMistake(base, s);
    const id = getActiveStemMistakes(s)[0].id;
    recordSharpenResult(id, true, s);
    recordSharpenResult(id, true, s);
    recordSharpenResult(id, true, s);
    expect(getActiveStemMistakeCount(s)).toBe(1); // streak 3, not yet mastered
    recordSharpenResult(id, true, s);
    expect(getActiveStemMistakeCount(s)).toBe(0); // streak 4, mastered
  });

  it("a wrong answer resets the streak", () => {
    addStemMistake(base, s);
    const id = getActiveStemMistakes(s)[0].id;
    recordSharpenResult(id, true, s);
    recordSharpenResult(id, false, s);
    recordSharpenResult(id, true, s);
    expect(getActiveStemMistakeCount(s)).toBe(1); // still active
  });

  it("reports the top mistake type", () => {
    addStemMistake({ ...base, problem: "a", type: "attention" }, s);
    addStemMistake({ ...base, problem: "b", type: "attention" }, s);
    addStemMistake({ ...base, problem: "c", type: "conceptual" }, s);
    expect(getTopStemMistakeType(s)).toEqual({ type: "attention", count: 2 });
  });

  it("persists to the registered key", () => {
    addStemMistake(base, s);
    expect(s.getItem(STEM_MISTAKES_KEY)).toContain("stem-math-m1a");
  });
});
