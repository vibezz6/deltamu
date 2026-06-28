import { describe, it, expect } from "vitest";
import { normalizeNoteText, shouldPersistMissedNote } from "@/features/uploads/missedNoteText";

describe("normalizeNoteText", () => {
  it("trims surrounding whitespace", () => {
    expect(normalizeNoteText("  hi  ")).toBe("hi");
    expect(normalizeNoteText("\n\n line \n")).toBe("line");
    expect(normalizeNoteText("")).toBe("");
    expect(normalizeNoteText("   ")).toBe("");
  });
});

describe("shouldPersistMissedNote", () => {
  it("does not persist empty text when no note exists yet", () => {
    expect(shouldPersistMissedNote({ current: "   ", lastSaved: null, hasNote: false })).toBe(false);
    expect(shouldPersistMissedNote({ current: "", lastSaved: null, hasNote: false })).toBe(false);
  });

  it("persists fresh, non-empty text", () => {
    expect(shouldPersistMissedNote({ current: "sign slips", lastSaved: null, hasNote: false })).toBe(
      true,
    );
  });

  it("skips redundant saves when the text is unchanged (ignoring whitespace)", () => {
    expect(
      shouldPersistMissedNote({ current: "sign slips", lastSaved: "sign slips", hasNote: true }),
    ).toBe(false);
    expect(
      shouldPersistMissedNote({ current: "  sign slips  ", lastSaved: "sign slips", hasNote: true }),
    ).toBe(false);
  });

  it("persists an edit to existing text", () => {
    expect(
      shouldPersistMissedNote({
        current: "sign slips and order",
        lastSaved: "sign slips",
        hasNote: true,
      }),
    ).toBe(true);
  });

  it("allows clearing an existing note (empty text, note already exists)", () => {
    expect(shouldPersistMissedNote({ current: "", lastSaved: "sign slips", hasNote: true })).toBe(
      true,
    );
  });
});
