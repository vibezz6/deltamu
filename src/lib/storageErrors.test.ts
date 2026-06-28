import { beforeEach, describe, expect, it } from "vitest";
import {
  clearStorageErrors,
  loadStorageErrors,
  recordStorageReadError,
  STORAGE_ERRORS_KEY,
} from "@/lib/storageErrors";

function mockStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k) => map.get(k) ?? null,
    key: (i) => [...map.keys()][i] ?? null,
    removeItem: (k) => map.delete(k),
    setItem: (k, v) => map.set(k, v),
  } as Storage;
}

describe("storageErrors", () => {
  let storage: Storage;

  beforeEach(() => {
    storage = mockStorage();
  });

  it("starts empty", () => {
    expect(loadStorageErrors(storage)).toEqual([]);
  });

  it("records read errors with timestamp", () => {
    recordStorageReadError("learnv2_progress", "parse failed", storage);
    const entries = loadStorageErrors(storage);
    expect(entries).toHaveLength(1);
    expect(entries[0]?.key).toBe("learnv2_progress");
    expect(entries[0]?.error).toBe("parse failed");
    expect(entries[0]?.timestamp).toMatch(/^\d{4}-/);
  });

  it("dedupes by key keeping newest first", () => {
    recordStorageReadError("learnv2_progress", "first", storage);
    recordStorageReadError("learnv2_preferences", "other", storage);
    recordStorageReadError("learnv2_progress", "second", storage);
    const entries = loadStorageErrors(storage);
    expect(entries).toHaveLength(2);
    expect(entries[0]?.key).toBe("learnv2_progress");
    expect(entries[0]?.error).toBe("second");
    expect(entries[1]?.key).toBe("learnv2_preferences");
  });

  it("caps at 10 entries", () => {
    for (let i = 0; i < 12; i++) {
      recordStorageReadError(`key-${i}`, `err-${i}`, storage);
    }
    expect(loadStorageErrors(storage)).toHaveLength(10);
    expect(loadStorageErrors(storage)[0]?.key).toBe("key-11");
  });

  it("clearStorageErrors removes the log", () => {
    recordStorageReadError("learnv2_progress", "x", storage);
    clearStorageErrors(storage);
    expect(storage.getItem(STORAGE_ERRORS_KEY)).toBeNull();
  });
});
