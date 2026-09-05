import { describe, expect, it } from "vitest";
import {
  emptyProgress,
  markLocalCompleted,
  markLocalStarted,
  parseLocalProgress,
  readLocalProgress,
  serializeLocalProgress,
} from "@/features/stem/desk/localProgress";
import type { CursorStore } from "@/features/stem/desk/cursor";

function memoryStore(seed: Record<string, string> = {}): CursorStore {
  const data = { ...seed };
  return {
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value;
    },
    removeItem: (key) => {
      delete data[key];
    },
  };
}

describe("parseLocalProgress", () => {
  it("reads JSON and pipe encodings", () => {
    expect(
      parseLocalProgress({ v: 1, lastSlug: "a", completed: ["a", "a", ""] }),
    ).toEqual({ v: 1, lastSlug: "a", completed: ["a"] });
    expect(parseLocalProgress("1|b|a,b")).toEqual({
      v: 1,
      lastSlug: "b",
      completed: ["a", "b"],
    });
    expect(parseLocalProgress("1||")).toEqual(emptyProgress());
    expect(parseLocalProgress("nope")).toBeNull();
    expect(parseLocalProgress(null)).toBeNull();
  });
});

describe("serializeLocalProgress", () => {
  it("round-trips through the cookie encoding", () => {
    const progress = { v: 1 as const, lastSlug: "fractions", completed: ["integers"] };
    expect(parseLocalProgress(serializeLocalProgress(progress))).toEqual(progress);
  });
});

describe("markLocalStarted / markLocalCompleted", () => {
  it("records lastSlug without completing", () => {
    const store = memoryStore();
    expect(markLocalStarted("integers-absolute-value", store)).toEqual({
      v: 1,
      lastSlug: "integers-absolute-value",
      completed: [],
    });
    expect(readLocalProgress(store).lastSlug).toBe("integers-absolute-value");
  });

  it("appends a completion once", () => {
    const store = memoryStore();
    markLocalStarted("a", store);
    markLocalCompleted("a", store);
    const again = markLocalCompleted("a", store);
    expect(again.completed).toEqual(["a"]);
    expect(again.lastSlug).toBe("a");
  });
});
