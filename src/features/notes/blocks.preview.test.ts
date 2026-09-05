import { describe, it, expect } from "vitest";
import { notePreviewFromRows, type NoteBlockPreviewRow } from "@/features/notes/blocks";

let n = 0;
const row = (
  type: NoteBlockPreviewRow["type"],
  content: NoteBlockPreviewRow["content"],
  upload_id: string | null = null,
): NoteBlockPreviewRow => ({ id: `b-${n++}`, type, content, upload_id });

describe("notePreviewFromRows", () => {
  it("uses the first non-empty text block (skipping blank ones)", () => {
    expect(
      notePreviewFromRows([
        row("text", { text: "   " }),
        row("text", { text: "Add the numerators" }),
      ]),
    ).toBe("Add the numerators");
  });

  it("reads a heading or checklist line too", () => {
    expect(notePreviewFromRows([row("heading", { text: "Fractions" })])).toBe("Fractions");
    expect(
      notePreviewFromRows([row("checklist", { text: "Simplify", checked: false })]),
    ).toBe("Simplify");
  });

  it("labels an image-first note 'Image'", () => {
    expect(notePreviewFromRows([row("image", { alt: "" }, "upload-1")])).toBe("Image");
  });

  it("falls back to a calm placeholder when there's nothing readable", () => {
    expect(notePreviewFromRows([])).toBe("No additional text");
    expect(notePreviewFromRows([row("divider", {})])).toBe("No additional text");
  });

  it("truncates long text with an ellipsis", () => {
    const out = notePreviewFromRows([row("text", { text: "x".repeat(200) })]);
    expect(out.endsWith("…")).toBe(true);
    expect(out.length).toBeLessThanOrEqual(80);
  });
});
