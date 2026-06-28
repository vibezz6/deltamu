import { describe, expect, it } from "vitest";
import { QUIZ_PROGRESS_PREFIX } from "@/lib/storageRegistry";
import { runStoragePrune } from "@/lib/storagePrune";

function mockStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => map.set(k, v),
    removeItem: (k: string) => map.delete(k),
    clear: () => map.clear(),
    key: (i: number) => [...map.keys()][i] ?? null,
    get length() {
      return map.size;
    },
  } satisfies Storage;
}

describe("storagePrune", () => {
  it("removes orphan quiz-progress keys with an empty node id", () => {
    const storage = mockStorage();
    storage.setItem(QUIZ_PROGRESS_PREFIX, "{}"); // empty nodeId -> orphan
    storage.setItem(`${QUIZ_PROGRESS_PREFIX}m1`, "{}"); // valid nodeId -> kept
    const report = runStoragePrune(storage);
    expect(report.orphanQuizKeysRemoved).toBe(1);
    expect(storage.getItem(`${QUIZ_PROGRESS_PREFIX}m1`)).not.toBeNull();
    expect(storage.getItem(QUIZ_PROGRESS_PREFIX)).toBeNull();
  });

  it("leaves storage untouched when there are no orphan keys", () => {
    const storage = mockStorage();
    storage.setItem(`${QUIZ_PROGRESS_PREFIX}m1`, "{}");
    const report = runStoragePrune(storage);
    expect(report.orphanQuizKeysRemoved).toBe(0);
    expect(storage.length).toBe(1);
  });
});
