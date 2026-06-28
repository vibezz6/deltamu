import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { STORAGE_ERRORS_KEY, loadStorageErrors } from "@/lib/storageErrors";
import { readJsonSafe } from "@/lib/storageJson";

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

describe("readJsonSafe", () => {
  let storage: Storage;

  beforeEach(() => {
    storage = mockStorage();
    vi.stubGlobal("localStorage", storage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("logs parse failures without removing the corrupt key", () => {
    storage.setItem("learnv2_test_corrupt", "{not-json");
    const value = readJsonSafe(storage, "learnv2_test_corrupt", { ok: true });
    expect(value).toEqual({ ok: true });
    expect(storage.getItem("learnv2_test_corrupt")).toBe("{not-json");
    const errors = loadStorageErrors(storage);
    expect(errors.some((e) => e.key === "learnv2_test_corrupt")).toBe(true);
    storage.removeItem(STORAGE_ERRORS_KEY);
  });

  it("returns fallback when JSON is a valid array but shape expects an object", () => {
    storage.setItem("learnv2_prefs_shape", JSON.stringify([1, 2, 3]));
    const isPrefs = (value: unknown): value is { ok: boolean } =>
      typeof value === "object" && value !== null && "ok" in value;
    const value = readJsonSafe(storage, "learnv2_prefs_shape", { ok: false }, isPrefs);
    expect(value).toEqual({ ok: false });
    const errors = loadStorageErrors(storage);
    expect(errors.some((e) => e.key === "learnv2_prefs_shape")).toBe(true);
  });

  it("returns fallback for wrong object shape", () => {
    storage.setItem("learnv2_progress_shape", JSON.stringify({ foo: 1 }));
    const isProgress = (value: unknown): value is { ok: boolean } =>
      typeof value === "object" && value !== null && "ok" in value;
    const value = readJsonSafe(storage, "learnv2_progress_shape", { ok: true }, isProgress);
    expect(value).toEqual({ ok: true });
    const errors = loadStorageErrors(storage);
    expect(errors.some((e) => e.key === "learnv2_progress_shape")).toBe(true);
  });
});
