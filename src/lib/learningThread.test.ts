import { describe, it, expect, beforeEach } from "vitest";
import {
  saveThread,
  getThread,
  bumpConceptsStrengthened,
  threadGreeting,
  type ThreadSnapshot,
} from "@/lib/learningThread";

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

const snap: ThreadSnapshot = {
  lessonId: "stem-math-m1a",
  lessonTitle: "Integers",
  focus: "math",
  accuracy: 90,
  topMistakeType: "attention",
  conceptsStrengthened: 1,
  at: Date.now(),
};

describe("learningThread", () => {
  let s: Storage;
  beforeEach(() => {
    s = mockStorage();
  });

  it("round-trips a snapshot", () => {
    saveThread(snap, s);
    expect(getThread(s)?.lessonTitle).toBe("Integers");
  });

  it("returns null when empty", () => {
    expect(getThread(s)).toBeNull();
  });

  it("bumps concepts strengthened", () => {
    saveThread(snap, s);
    bumpConceptsStrengthened(2, s);
    expect(getThread(s)?.conceptsStrengthened).toBe(3);
  });

  it("greets with continuity when a thread exists", () => {
    expect(threadGreeting(snap)).toContain("Integers");
    expect(threadGreeting(snap)).toContain("attention");
  });

  it("greets generically with no thread", () => {
    expect(threadGreeting(null)).toContain("First deep-work block");
  });
});
