import { describe, it, expect } from "vitest";
import { readModel } from "@/features/notes/readModel";
import type { NoteBlock } from "@/features/notes/blocks";

// Tiny builders for predictable, readable fixtures.
const text = (id: string, t: string): NoteBlock => ({ id, type: "text", text: t });
const heading = (id: string, t: string): NoteBlock => ({ id, type: "heading", text: t });
const check = (id: string, t: string, checked: boolean): NoteBlock => ({
  id,
  type: "checklist",
  text: t,
  checked,
});
const divider = (id: string): NoteBlock => ({ id, type: "divider" });
const image = (id: string, uploadId: string | null): NoteBlock => ({
  id,
  type: "image",
  uploadId,
  url: uploadId ? "signed://x" : null,
  alt: "",
});

const ids = (blocks: NoteBlock[]) => blocks.map((b) => b.id);

describe("readModel — calm read/preview projection", () => {
  it("drops empty image placeholders wherever they sit", () => {
    const input = [text("t1", "hi"), image("i1", null), text("t2", "bye")];
    expect(ids(readModel(input))).toEqual(["t1", "t2"]);
  });

  it("drops a trailing empty image placeholder", () => {
    const input = [text("t1", "a"), image("i1", null)];
    expect(ids(readModel(input))).toEqual(["t1"]);
  });

  it("trims a trailing run of blank lines and dividers", () => {
    const input = [
      text("t1", "hi"),
      check("c1", "   ", false),
      divider("d1"),
      text("t2", ""),
    ];
    expect(ids(readModel(input))).toEqual(["t1"]);
  });

  it("keeps dividers and blank lines that sit between content", () => {
    const input = [text("t1", "a"), divider("d1"), text("t2", ""), heading("h1", "B")];
    expect(ids(readModel(input))).toEqual(["t1", "d1", "t2", "h1"]);
  });

  it("returns an empty list for an all-empty note", () => {
    expect(readModel([text("t1", "")])).toEqual([]);
    expect(readModel([text("t1", ""), text("t2", "  "), divider("d1")])).toEqual([]);
  });

  it("keeps a real (uploaded) image and any content around it", () => {
    expect(ids(readModel([image("i1", "u1"), text("t1", "caption")]))).toEqual(["i1", "t1"]);
    expect(ids(readModel([text("t1", "a"), image("i1", "u1")]))).toEqual(["t1", "i1"]);
  });

  it("keeps a checked checklist item (it is still content)", () => {
    const input = [check("c1", "done", true), check("c2", "", false)];
    // c2 is a blank trailing line — trimmed; the checked c1 stays.
    expect(ids(readModel(input))).toEqual(["c1"]);
  });

  it("does not mutate the input array", () => {
    const input = [text("t1", "a"), divider("d1")];
    const before = ids(input);
    const result = readModel(input);
    expect(result).not.toBe(input);
    expect(ids(input)).toEqual(before);
  });
});
