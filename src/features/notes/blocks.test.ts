import { describe, it, expect } from "vitest";
import {
  blockFromRow,
  contentForBlock,
  createBlock,
  insertBlock,
  isEmptyBlock,
  moveBlock,
  notePreview,
  removeBlock,
  setBlockText,
  toggleChecklist,
  type ChecklistBlock,
  type NoteBlock,
} from "@/features/notes/blocks";

/** Build a simple ordered list of text blocks with predictable ids. */
function textBlocks(...ids: string[]): NoteBlock[] {
  return ids.map((id) => ({ id, type: "text", text: id }));
}

describe("createBlock", () => {
  it("creates an empty block of each type with the given id", () => {
    expect(createBlock("text", "a")).toEqual({ id: "a", type: "text", text: "" });
    expect(createBlock("heading", "b")).toEqual({ id: "b", type: "heading", text: "" });
    expect(createBlock("checklist", "c")).toEqual({
      id: "c",
      type: "checklist",
      text: "",
      checked: false,
    });
    expect(createBlock("image", "d")).toEqual({
      id: "d",
      type: "image",
      uploadId: null,
      url: null,
      alt: "",
    });
    expect(createBlock("divider", "e")).toEqual({ id: "e", type: "divider" });
  });
});

describe("moveBlock — the pure reorder", () => {
  it("moves a block up one step", () => {
    const result = moveBlock(textBlocks("a", "b", "c"), "b", "up");
    expect(result.map((b) => b.id)).toEqual(["b", "a", "c"]);
  });

  it("moves a block down one step", () => {
    const result = moveBlock(textBlocks("a", "b", "c"), "b", "down");
    expect(result.map((b) => b.id)).toEqual(["a", "c", "b"]);
  });

  it("is a no-op at the top edge (up) and bottom edge (down)", () => {
    expect(moveBlock(textBlocks("a", "b", "c"), "a", "up").map((b) => b.id)).toEqual([
      "a",
      "b",
      "c",
    ]);
    expect(moveBlock(textBlocks("a", "b", "c"), "c", "down").map((b) => b.id)).toEqual([
      "a",
      "b",
      "c",
    ]);
  });

  it("is a no-op for an unknown id and never mutates the input", () => {
    const input = textBlocks("a", "b");
    const result = moveBlock(input, "zzz", "up");
    expect(result.map((b) => b.id)).toEqual(["a", "b"]);
    expect(result).not.toBe(input);
    expect(input.map((b) => b.id)).toEqual(["a", "b"]);
  });
});

describe("insertBlock / removeBlock", () => {
  it("inserts after a given id", () => {
    const result = insertBlock(textBlocks("a", "b"), createBlock("text", "x"), "a");
    expect(result.map((b) => b.id)).toEqual(["a", "x", "b"]);
  });

  it("appends when afterId is null or unknown", () => {
    expect(
      insertBlock(textBlocks("a", "b"), createBlock("text", "x"), null).map((b) => b.id),
    ).toEqual(["a", "b", "x"]);
    expect(
      insertBlock(textBlocks("a", "b"), createBlock("text", "y"), "nope").map((b) => b.id),
    ).toEqual(["a", "b", "y"]);
  });

  it("removes by id (no-op when absent)", () => {
    expect(removeBlock(textBlocks("a", "b", "c"), "b").map((b) => b.id)).toEqual(["a", "c"]);
    expect(removeBlock(textBlocks("a"), "zzz").map((b) => b.id)).toEqual(["a"]);
  });
});

describe("setBlockText / toggleChecklist", () => {
  it("sets text on textual blocks only", () => {
    const blocks: NoteBlock[] = [
      { id: "h", type: "heading", text: "" },
      { id: "d", type: "divider" },
    ];
    const next = setBlockText(blocks, "h", "Hello");
    expect((next[0] as { text: string }).text).toBe("Hello");
    // divider is untouched
    expect(next[1]).toEqual({ id: "d", type: "divider" });
  });

  it("toggles a checklist block and leaves others alone", () => {
    const blocks: NoteBlock[] = [
      { id: "c", type: "checklist", text: "do", checked: false },
      { id: "t", type: "text", text: "x" },
    ];
    const once = toggleChecklist(blocks, "c");
    expect((once[0] as ChecklistBlock).checked).toBe(true);
    const twice = toggleChecklist(once, "c");
    expect((twice[0] as ChecklistBlock).checked).toBe(false);
    // toggling a non-checklist id is a no-op
    expect(toggleChecklist(blocks, "t")).toEqual(blocks);
  });
});

describe("isEmptyBlock / notePreview", () => {
  it("detects empty blocks", () => {
    expect(isEmptyBlock({ id: "1", type: "text", text: "   " })).toBe(true);
    expect(isEmptyBlock({ id: "2", type: "text", text: "hi" })).toBe(false);
    expect(isEmptyBlock({ id: "3", type: "divider" })).toBe(true);
    expect(isEmptyBlock({ id: "4", type: "image", uploadId: null, url: null, alt: "" })).toBe(true);
    expect(isEmptyBlock({ id: "5", type: "image", uploadId: "u", url: "x", alt: "" })).toBe(false);
  });

  it("previews the first non-empty text, truncating long lines", () => {
    const blocks: NoteBlock[] = [
      { id: "1", type: "divider" },
      { id: "2", type: "text", text: "" },
      { id: "3", type: "heading", text: "First real line" },
    ];
    expect(notePreview(blocks)).toBe("First real line");

    const long = "x".repeat(200);
    const preview = notePreview([{ id: "1", type: "text", text: long }], 80);
    expect(preview.length).toBe(80);
    expect(preview.endsWith("…")).toBe(true);

    expect(notePreview([{ id: "1", type: "divider" }])).toBe("No additional text");
  });
});

describe("row <-> model mapping", () => {
  it("maps persisted rows into typed blocks", () => {
    expect(blockFromRow({ id: "1", type: "text", content: { text: "hi" }, upload_id: null })).toEqual(
      { id: "1", type: "text", text: "hi" },
    );
    expect(
      blockFromRow({ id: "2", type: "checklist", content: { text: "do", checked: true }, upload_id: null }),
    ).toEqual({ id: "2", type: "checklist", text: "do", checked: true });
    expect(
      blockFromRow({ id: "3", type: "image", content: { alt: "a" }, upload_id: "up1" }, "signed://x"),
    ).toEqual({ id: "3", type: "image", uploadId: "up1", url: "signed://x", alt: "a" });
    expect(blockFromRow({ id: "4", type: "divider", content: {}, upload_id: null })).toEqual({
      id: "4",
      type: "divider",
    });
  });

  it("is defensive against malformed content json", () => {
    expect(blockFromRow({ id: "1", type: "text", content: null, upload_id: null })).toEqual({
      id: "1",
      type: "text",
      text: "",
    });
    expect(
      blockFromRow({ id: "2", type: "checklist", content: "oops" as never, upload_id: null }),
    ).toEqual({ id: "2", type: "checklist", text: "", checked: false });
  });

  it("round-trips content for persistence", () => {
    expect(contentForBlock({ id: "1", type: "text", text: "hi" })).toEqual({ text: "hi" });
    expect(contentForBlock({ id: "2", type: "checklist", text: "d", checked: true })).toEqual({
      text: "d",
      checked: true,
    });
    expect(
      contentForBlock({ id: "3", type: "image", uploadId: "u", url: "x", alt: "alt" }),
    ).toEqual({ alt: "alt" });
    expect(contentForBlock({ id: "4", type: "divider" })).toEqual({});
  });
});
