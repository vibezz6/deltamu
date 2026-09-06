import { describe, expect, it } from "vitest";
import {
  DEFAULT_NAME,
  emptyProfile,
  parseProfile,
  readProfile,
  writeProfile,
} from "@/features/prep/profile";
import { applyBackup, collectBackup, parseBackup } from "@/features/prep/backup";

function memStore(seed: Record<string, string> = {}) {
  const data = new Map(Object.entries(seed));
  return {
    getItem: (key: string) => (data.has(key) ? data.get(key)! : null),
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
    get length() {
      return data.size;
    },
    key: (index: number) => [...data.keys()][index] ?? null,
  };
}

describe("local profile", () => {
  it("defaults to vibezz and tolerates junk", () => {
    expect(emptyProfile()).toEqual({
      v: 1,
      name: DEFAULT_NAME,
      sittingMinutes: 60,
    });
    expect(parseProfile(null)).toBeNull();
    expect(parseProfile("  ")).toBeNull();
    expect(parseProfile({ v: 1, name: "  Ana  " })).toEqual({
      v: 1,
      name: "Ana",
      sittingMinutes: 60,
    });
    expect(readProfile(memStore())).toEqual(emptyProfile());
  });

  it("round-trips a name and falls back on blank", () => {
    const store = memStore();
    expect(writeProfile("  vibezz  ", store).name).toBe("vibezz");
    expect(readProfile(store).name).toBe("vibezz");
    expect(writeProfile("   ", store).name).toBe(DEFAULT_NAME);
  });

  it("keeps sittingMinutes through v1 profiles without the field", () => {
    expect(parseProfile({ v: 1, name: "Ana" })).toEqual({
      v: 1,
      name: "Ana",
      sittingMinutes: 60,
    });
    expect(parseProfile({ v: 1, name: "Ana", sittingMinutes: 45 })?.sittingMinutes).toBe(45);
    const store = memStore();
    writeProfile("vibezz", store, 45);
    expect(readProfile(store).sittingMinutes).toBe(45);
  });
});

describe("backup", () => {
  it("exports only prep/simplework keys and restores them", () => {
    const store = memStore({
      prep_notebook: "[1]",
      simplework_local_progress: "1|a|a",
      other_app: "x",
    });
    const doc = collectBackup(store, () => ({
      prep_show_legacy: "1",
      session: "abc",
    }));
    expect(doc.localStorage).toEqual({
      prep_notebook: "[1]",
      simplework_local_progress: "1|a|a",
    });
    expect(doc.cookies).toEqual({ prep_show_legacy: "1" });

    const target = memStore();
    const written: Record<string, string> = {};
    applyBackup(doc, target, (k, v) => void ((written[k] = v)));
    expect(target.getItem("prep_notebook")).toBe("[1]");
    expect(written).toEqual({ prep_show_legacy: "1" });
    expect(parseBackup(doc)).toEqual(doc);
    expect(parseBackup({ v: 1, localStorage: {}, cookies: {} })).not.toBeNull();
    expect(parseBackup({ v: 3 })).toBeNull();
  });
});
