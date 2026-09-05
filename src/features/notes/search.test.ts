import { describe, it, expect } from "vitest";
import { noteMatchesQuery, filterNotes } from "@/features/notes/search";

const note = (over: {
  title?: string | null;
  preview?: string | null;
  lessonTitle?: string | null;
}) => ({ title: null, preview: null, lessonTitle: null, ...over });

describe("noteMatchesQuery", () => {
  it("matches everything on an empty / whitespace query", () => {
    expect(noteMatchesQuery(note({ title: "Fractions" }), "")).toBe(true);
    expect(noteMatchesQuery(note({ title: "Fractions" }), "   ")).toBe(true);
  });

  it("matches the title, case-insensitively", () => {
    expect(noteMatchesQuery(note({ title: "Fractions" }), "frac")).toBe(true);
    expect(noteMatchesQuery(note({ title: "Fractions" }), "FRACTIONS")).toBe(true);
    expect(noteMatchesQuery(note({ title: "Fractions" }), "xyz")).toBe(false);
  });

  it("matches the preview and the lesson label too", () => {
    expect(noteMatchesQuery(note({ preview: "common denominator first" }), "denominator")).toBe(true);
    expect(noteMatchesQuery(note({ lessonTitle: "Integers & Absolute Value" }), "absolute")).toBe(true);
  });

  it("is null-safe (no fields → only the empty query matches)", () => {
    expect(noteMatchesQuery(note({}), "anything")).toBe(false);
    expect(noteMatchesQuery(note({}), "")).toBe(true);
  });
});

describe("filterNotes", () => {
  const notes = [
    note({ title: "Fractions", preview: "add the numerators" }),
    note({ title: "Percents", lessonTitle: "Percents, Ratios & Proportions" }),
  ];

  it("returns all notes on an empty query", () => {
    expect(filterNotes(notes, "")).toHaveLength(2);
  });

  it("filters to matches across fields", () => {
    expect(filterNotes(notes, "ratios").map((n) => n.title)).toEqual(["Percents"]);
    expect(filterNotes(notes, "numerators").map((n) => n.title)).toEqual(["Fractions"]);
  });

  it("returns none when nothing matches", () => {
    expect(filterNotes(notes, "calculus")).toHaveLength(0);
  });
});
