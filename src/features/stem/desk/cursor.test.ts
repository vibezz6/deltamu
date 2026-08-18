import { describe, expect, it } from "vitest";
import {
  clearCursor,
  cursorKey,
  readCursor,
  writeCursor,
  type CursorStore,
} from "@/features/stem/desk/cursor";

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
