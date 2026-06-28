import { describe, expect, it, vi } from "vitest";
import {
  downloadManagedBackupFile,
  exportManagedStorage,
  listBackupRestoreKeys,
  parseBackupKeys,
  restoreManagedStorageBackup,
} from "@/lib/backupFormat";
import { STORAGE_KEYS } from "@/lib/storageRegistry";

function mapStorage(seed: Record<string, string> = {}): Storage {
  const map = new Map<string, string>(Object.entries(seed));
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

describe("backupFormat", () => {
  it("accepts version 2 and 3", () => {
    const v2 = parseBackupKeys({ version: 2, keys: { learnv2_progress: "{}" } });
    const v3 = parseBackupKeys({ version: 3, keys: { learnv2_activity_v1: "[]" } });
    expect("error" in v2).toBe(false);
    expect("error" in v3).toBe(false);
    if (!("error" in v2)) expect(v2.version).toBe(2);
    if (!("error" in v3)) expect(v3.version).toBe(3);
  });

  it("rejects unknown versions", () => {
    const result = parseBackupKeys({ version: 1, keys: {} });
    expect("error" in result).toBe(true);
  });

  it("listBackupRestoreKeys returns allowed keys only", () => {
    const json = JSON.stringify({
      version: 3,
      keys: {
        learnv2_progress: "{}",
        learnv2_focus_session_v1: "{}",
        learnv2_openrouter_key: "x",
      },
    });
    const result = listBackupRestoreKeys(json);
    expect("error" in result).toBe(false);
    if (!("error" in result)) {
      expect(result.keys).toContain("learnv2_progress");
      expect(result.keys).not.toContain("learnv2_focus_session_v1");
      expect(result.keys).not.toContain("learnv2_openrouter_key");
    }
  });

  it("excludes ephemeral and secret keys from export, includes real data", () => {
    const storage = mapStorage({
      learnv2_progress: JSON.stringify({ state: { data: { totalXp: 10 } } }),
      learnv2_reminders_v1: JSON.stringify({ enabled: true }),
      learnv2_focus_session_v1: JSON.stringify({ active: { id: "x" } }), // ephemeral
      learnv2_reminders_fired_v1: JSON.stringify({ daily: "2026-05-29" }), // ephemeral
      learnv2_openrouter_key: "sk-secret", // secret
    });
    const exported = JSON.parse(exportManagedStorage(storage)) as {
      keys: Record<string, string>;
    };
    expect(exported.keys.learnv2_progress).toBeTruthy();
    expect(exported.keys.learnv2_reminders_v1).toBeTruthy();
    expect(exported.keys.learnv2_focus_session_v1).toBeUndefined();
    expect(exported.keys.learnv2_reminders_fired_v1).toBeUndefined();
    expect(exported.keys.learnv2_openrouter_key).toBeUndefined();
  });

  it("round-trips real data through export -> clear -> import", () => {
    const source = mapStorage({
      learnv2_progress: JSON.stringify({ state: { data: { totalXp: 42 } } }),
      learnv2_sat_mistakes_v1: JSON.stringify([{ id: "m1" }]),
      learnv2_preferences: JSON.stringify({ state: { satTestDate: "2026-08-22" } }),
    });
    const exported = exportManagedStorage(source);

    const target = mapStorage();
    const result = restoreManagedStorageBackup(exported, target);
    expect(result.success).toBe(true);
    expect(target.getItem("learnv2_progress")).toBe(source.getItem("learnv2_progress"));
    expect(target.getItem("learnv2_sat_mistakes_v1")).toBe(
      source.getItem("learnv2_sat_mistakes_v1"),
    );
    expect(target.getItem("learnv2_preferences")).toBe(source.getItem("learnv2_preferences"));
  });

  it("includes exportedAt timestamp", () => {
    const storage = mapStorage({ learnv2_progress: "{}" });
    const exported = JSON.parse(exportManagedStorage(storage)) as { exportedAt?: string };
    expect(exported.exportedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it("reports missing expected keys on import", () => {
    const json = JSON.stringify({
      version: 3,
      keys: { learnv2_sat_mistakes_v1: "[]" },
    });
    const result = restoreManagedStorageBackup(json, mapStorage());
    expect(result.success).toBe(true);
    expect(result.importReport?.missingExpected).toContain("learnv2_progress");
    expect(result.importReport?.missingExpected).toContain("learnv2_preferences");
  });

  it("notes older backup format version", () => {
    const json = JSON.stringify({ version: 2, keys: { learnv2_progress: "{}" } });
    const result = restoreManagedStorageBackup(json, mapStorage());
    expect(result.importReport?.versionNote).toMatch(/format v2/);
  });

  it("malformed JSON aborts with zero writes", () => {
    const storage = mapStorage({
      learnv2_progress: JSON.stringify({ state: { data: { totalXp: 10 } } }),
      learnv2_preferences: "{}",
    });
    const snapshot = Object.fromEntries(
      [...Array(storage.length)].map((_, i) => {
        const key = storage.key(i)!;
        return [key, storage.getItem(key)];
      }),
    );

    const malformed = restoreManagedStorageBackup("{not-json", storage);
    expect(malformed.success).toBe(false);
    expect(malformed.error).toBe("Failed to parse import file.");

    const truncated = restoreManagedStorageBackup('{"version":3,"keys":{"learnv2_progress":', storage);
    expect(truncated.success).toBe(false);

    for (const [key, value] of Object.entries(snapshot)) {
      expect(storage.getItem(key)).toBe(value);
    }
  });

  it("invalid key leaves prior storage intact (atomic validate)", () => {
    const storage = mapStorage({
      learnv2_progress: JSON.stringify({ state: { data: { totalXp: 99 } } }),
      learnv2_preferences: "{}",
    });
    const json = JSON.stringify({
      version: 3,
      keys: {
        learnv2_progress: JSON.stringify({ state: { data: { totalXp: 0 } } }),
        not_app_key: "bad",
      },
    });
    const result = restoreManagedStorageBackup(json, storage);
    expect(result.success).toBe(false);
    expect(storage.getItem("learnv2_progress")).toContain("totalXp");
    expect(storage.getItem("learnv2_progress")).toContain("99");
    expect(storage.getItem("not_app_key")).toBeNull();
  });

  it("rolls back when removeItem throws mid-import", () => {
    const storage = mapStorage({
      learnv2_progress: JSON.stringify({ state: { data: { totalXp: 99 } } }),
      learnv2_bookmarks: "[]",
    });
    const originalRemoveItem = storage.removeItem.bind(storage);
    let removeCount = 0;
    storage.removeItem = (key) => {
      removeCount += 1;
      if (removeCount === 1) throw new Error("QuotaExceededError");
      originalRemoveItem(key);
    };

    const json = JSON.stringify({
      version: 3,
      keys: {
        learnv2_progress: JSON.stringify({ state: { data: { totalXp: 0 } } }),
        learnv2_bookmarks: null,
        learnv2_preferences: "{}",
      },
    });
    const result = restoreManagedStorageBackup(json, storage);
    expect(result.success).toBe(false);
    expect(result.error).toBe("QuotaExceededError");
    expect(storage.getItem("learnv2_progress")).toContain("99");
    expect(storage.getItem("learnv2_bookmarks")).toBe("[]");
    expect(storage.getItem("learnv2_preferences")).toBeNull();
  });

  it("returns partial importReport and rolls back when setItem throws", () => {
    const storage = mapStorage({
      learnv2_progress: JSON.stringify({ state: { data: { totalXp: 99 } } }),
      learnv2_preferences: "{}",
    });
    const originalSetItem = storage.setItem.bind(storage);
    let writeCount = 0;
    storage.setItem = (key, value) => {
      writeCount += 1;
      if (writeCount === 2) throw new Error("QuotaExceededError");
      originalSetItem(key, value);
    };

    const json = JSON.stringify({
      version: 3,
      keys: {
        learnv2_progress: "{}",
        learnv2_preferences: '{"changed":true}',
        learnv2_bookmarks: "[]",
      },
    });
    const result = restoreManagedStorageBackup(json, storage);
    expect(result.success).toBe(false);
    expect(result.error).toBe("QuotaExceededError");
    expect(result.importReport?.restored).toHaveLength(1);
    expect(result.importReport?.restored).toContain("learnv2_progress");
    expect(storage.getItem("learnv2_progress")).toContain("totalXp");
    expect(storage.getItem("learnv2_progress")).toContain("99");
    expect(storage.getItem("learnv2_preferences")).toBe("{}");
    expect(storage.getItem("learnv2_bookmarks")).toBeNull();
  });

  it("rejects unknown managed key before any write", () => {
    const storage = mapStorage({
      learnv2_progress: JSON.stringify({ state: { data: { totalXp: 42 } } }),
    });
    const json = JSON.stringify({
      version: 3,
      keys: {
        learnv2_totally_unknown_v1: "{}",
        learnv2_progress: JSON.stringify({ state: { data: { totalXp: 0 } } }),
      },
    });
    const result = restoreManagedStorageBackup(json, storage);
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/Unknown storage key/);
    expect(storage.getItem("learnv2_progress")).toContain("42");
  });

  it("downloadManagedBackupFile exports managed keys and triggers download", () => {
    const storage = mapStorage({ learnv2_progress: "{}" });
    const click = vi.fn();
    const anchor = { click, href: "", download: "" };
    vi.stubGlobal("document", {
      createElement: () => anchor,
    });
    vi.stubGlobal("URL", {
      createObjectURL: () => "blob:test",
      revokeObjectURL: () => {},
    });

    downloadManagedBackupFile(storage);

    expect(click).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("exports every registry key marked backup:true with a sample value", () => {
    const storage = mapStorage();
    const staticKeys = STORAGE_KEYS.filter((e) => e.backup && !e.dynamicPrefix);
    for (const entry of staticKeys) {
      storage.setItem(entry.key, JSON.stringify({ test: entry.key }));
    }
    storage.setItem("learnapp_quiz_progress_v1_demo", JSON.stringify({ done: true }));

    const exported = JSON.parse(exportManagedStorage(storage)) as { keys: Record<string, string> };
    for (const entry of staticKeys) {
      expect(exported.keys[entry.key], entry.key).toBeTruthy();
    }
    expect(exported.keys["learnapp_quiz_progress_v1_demo"]).toBeTruthy();
  });

  it("round-trips dynamic quiz-progress prefix keys", () => {
    const quizKey = "learnapp_quiz_progress_v1_math-m1";
    const source = mapStorage({
      learnv2_progress: "{}",
      [quizKey]: JSON.stringify({ attempts: 2 }),
    });
    const exported = exportManagedStorage(source);
    const target = mapStorage();
    const result = restoreManagedStorageBackup(exported, target);
    expect(result.success).toBe(true);
    expect(target.getItem(quizKey)).toBe(source.getItem(quizKey));
  });

  it("excludes quarantine keys from export", () => {
    const storage = mapStorage({
      learnv2_progress: "{}",
      learnv2_progress_corrupt_1234567890: "{bad",
    });
    const exported = JSON.parse(exportManagedStorage(storage)) as { keys: Record<string, string> };
    expect(exported.keys.learnv2_progress).toBe("{}");
    expect(exported.keys.learnv2_progress_corrupt_1234567890).toBeUndefined();
  });

  it("rejects quarantine keys in import file", () => {
    const storage = mapStorage({ learnv2_progress: "{}" });
    const json = JSON.stringify({
      version: 3,
      keys: {
        learnv2_progress_corrupt_1: "{}",
      },
    });
    const result = restoreManagedStorageBackup(json, storage);
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/Quarantine/);
  });

  it("clears orphan backup keys not listed in import", () => {
    const storage = mapStorage({
      learnv2_progress: "{}",
      learnv2_bookmarks: "[]",
      learnv2_preferences: "{}",
    });
    const json = JSON.stringify({
      version: 3,
      keys: {
        learnv2_progress: JSON.stringify({ state: { data: { totalXp: 1 } } }),
      },
    });
    const result = restoreManagedStorageBackup(json, storage);
    expect(result.success).toBe(true);
    expect(storage.getItem("learnv2_bookmarks")).toBeNull();
    expect(storage.getItem("learnv2_preferences")).toBeNull();
    expect(result.importReport?.clearedOrphans).toContain("learnv2_bookmarks");
    expect(result.importReport?.clearedOrphans).toContain("learnv2_preferences");
  });
});
