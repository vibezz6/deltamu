import { QUIZ_PROGRESS_PREFIX } from "@/lib/storageRegistry";

export interface StoragePruneReport {
  orphanQuizKeysRemoved: number;
}

export function runStoragePrune(storage: Storage = localStorage): StoragePruneReport {
  const report: StoragePruneReport = {
    orphanQuizKeysRemoved: 0,
  };

  const keysToRemove: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key?.startsWith(QUIZ_PROGRESS_PREFIX)) continue;
    const nodeId = key.slice(QUIZ_PROGRESS_PREFIX.length);
    if (!nodeId.trim()) keysToRemove.push(key);
  }
  for (const key of keysToRemove) {
    storage.removeItem(key);
    report.orphanQuizKeysRemoved++;
  }

  return report;
}
