import { describe, expect, it } from "vitest";
import {
  clearCursor,
  cursorKey,
  parseCursor,
  preferCursor,
  readCursor,
  writeCursor,
  type CursorStore,
  type DeskCursor,
} from "@/features/stem/desk/cursor";

function cursor(partial: Partial<DeskCursor> & Pick<DeskCursor, "slug" | "index">): DeskCursor {
  return {
    v: 1,
    closed: false,
    revealed: {},
    selected: {},
    verdicts: {},
    extraReps: [],
    ...partial,
  };
}

function memoryStore(): CursorStore {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

describe("desk cursor", () => {
  it("round-trips a cursor for a slug", () => {
    const store = memoryStore();
    writeCursor(
      {
        v: 1,
        slug: "integers-absolute-value",
        index: 4,
        closed: false,
        revealed: { "try-0": true },
        selected: { "check-0": 1 },
        verdicts: { "try-0": "ok" },
        extraReps: [{ prompt: "redo me", solution: "1" }],
      },
      store,
    );
    const got = readCursor("integers-absolute-value", store);
    expect(got?.index).toBe(4);
    expect(got?.verdicts["try-0"]).toBe("ok");
    expect(got?.extraReps).toHaveLength(1);
  });

  it("returns null for a missing or other-slug cursor", () => {
    const store = memoryStore();
    expect(readCursor("integers-absolute-value", store)).toBeNull();
    writeCursor(
      {
        v: 1,
        slug: "other",
        index: 1,
        closed: false,
        revealed: {},
        selected: {},
        verdicts: {},
        extraReps: [],
      },
      store,
    );
    expect(readCursor("integers-absolute-value", store)).toBeNull();
  });

  it("clears the key", () => {
    const store = memoryStore();
    writeCursor(
      {
        v: 1,
        slug: "integers-absolute-value",
        index: 2,
        closed: false,
        revealed: {},
        selected: {},
        verdicts: {},
        extraReps: [],
      },
      store,
    );
    clearCursor("integers-absolute-value", store);
    expect(store.getItem(cursorKey("integers-absolute-value"))).toBeNull();
  });
});

describe("parseCursor", () => {
  it("accepts a valid payload for the requested slug", () => {
    const got = parseCursor(
      cursor({ slug: "integers-absolute-value", index: 3 }),
      "integers-absolute-value",
    );
    expect(got?.index).toBe(3);
  });

  it("rejects the wrong slug, version, or missing index", () => {
    expect(parseCursor(cursor({ slug: "other", index: 1 }), "integers-absolute-value")).toBeNull();
    expect(parseCursor({ ...cursor({ slug: "integers-absolute-value", index: 1 }), v: 2 }, "integers-absolute-value")).toBeNull();
    expect(parseCursor({ slug: "integers-absolute-value" }, "integers-absolute-value")).toBeNull();
    expect(parseCursor(null, "integers-absolute-value")).toBeNull();
  });
});

describe("preferCursor", () => {
  it("picks the cursor that is further through the lesson", () => {
    const early = cursor({ slug: "integers-absolute-value", index: 1 });
    const later = cursor({ slug: "integers-absolute-value", index: 6 });
    expect(preferCursor(early, later)?.index).toBe(6);
    expect(preferCursor(later, early)?.index).toBe(6);
  });

  it("on a tie, prefers the one with more revealed items", () => {
    const thin = cursor({ slug: "x", index: 2, revealed: { a: true } });
    const rich = cursor({ slug: "x", index: 2, revealed: { a: true, b: true } });
    expect(preferCursor(thin, rich)?.revealed).toEqual({ a: true, b: true });
  });

  it("returns whichever side exists", () => {
    const only = cursor({ slug: "x", index: 2 });
    expect(preferCursor(only, null)).toBe(only);
    expect(preferCursor(null, only)).toBe(only);
    expect(preferCursor(null, null)).toBeNull();
  });
});

