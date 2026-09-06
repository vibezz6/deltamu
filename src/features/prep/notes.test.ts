import { describe, expect, it } from "vitest";
import { reflectLibrary } from "@/features/prep/reflectLibrary";
import { searchNotes } from "@/features/prep/study";

describe("reflect library", () => {
  it("covers every built Track A sitting with a real prompt", () => {
    const lib = reflectLibrary();
    expect(lib).toHaveLength(10);
    for (const entry of lib) {
      expect(entry.prompt.length).toBeGreaterThan(0);
      expect(entry.slug).toMatch(/^prep-/);
    }
  });
});

describe("searchNotes", () => {
  it("is pure over parsed input and safe on empty query", () => {
    // No window in unit env: readNotes() returns [] — search must not throw.
    expect(searchNotes("")).toEqual([]);
    expect(searchNotes("place")).toEqual([]);
  });
});
