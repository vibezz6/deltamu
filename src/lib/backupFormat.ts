import {
  QUIZ_PROGRESS_PREFIX,
  V2_STORAGE_KEY,
  isBackupKeyAllowed,
  isKnownStorageKey,
  isManagedStorageKey,
  isQuarantineStorageKey,
} from "@/lib/storageRegistry";

const PROGRESS_KEY_PREFIXES = [
  QUIZ_PROGRESS_PREFIX,
  "learnapp_we_v2_",
  "learnv2_quiz_intro_dismissed_",
] as const;

export function isProgressStorageKey(key: string): boolean {
  if (key === V2_STORAGE_KEY) return true;
  return PROGRESS_KEY_PREFIXES.some((prefix) => key.startsWith(prefix));
}

export const BACKUP_FORMAT_VERSION = 3;

/** Core keys a full backup should include (warn when absent on import). */
export const EXPECTED_BACKUP_KEYS = [
  "learnv2_progress",
  "learnv2_preferences",
] as const;

export function listMissingExpectedBackupKeys(
  keys: Record<string, unknown>,
): string[] {
  return EXPECTED_BACKUP_KEYS.filter((key) => !(key in keys));
}

export interface BackupImportReport {
  restored: string[];
  skipped: string[];
  removed: string[];
  clearedOrphans: string[];
  missingExpected: string[];
  formatVersion: number;
  versionNote?: string;
}

export interface BackupRestoreResult {
  success: boolean;
  error?: string;
  importReport?: BackupImportReport;
  progressRaw?: string | null;
  /** Full backup-eligible snapshot taken before import (for caller rollback). */
  preRestoreSnapshot?: Record<string, string | null>;
  partialRestore?: boolean;
}

function collectBackupAllowedSnapshot(storage: Storage): Record<string, string | null> {
  const snapshot: Record<string, string | null> = {};
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key && isBackupKeyAllowed(key)) {
      snapshot[key] = storage.getItem(key);
    }
  }
  return snapshot;
}

/** Restore storage to a pre-import snapshot of all backup-eligible keys. */
export function rollbackManagedStorageSnapshot(
  storage: Storage,
  snapshot: Record<string, string | null>,
): boolean {
  let ok = true;
  const currentKeys = new Set<string>();
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key && isBackupKeyAllowed(key)) currentKeys.add(key);
  }
  for (const key of currentKeys) {
    if (!(key in snapshot)) {
      try {
        storage.removeItem(key);
      } catch {
        ok = false;
      }
    }
  }
  for (const [key, value] of Object.entries(snapshot)) {
    try {
      if (value === null) storage.removeItem(key);
      else storage.setItem(key, value);
    } catch {
      ok = false;
    }
  }
  return ok;
}

/** Keys that would be restored from a full progress export (for import confirmation). */
export function listBackupRestoreKeys(
  json: string,
): { keys: string[] } | { error: string } {
  try {
    const parsed = JSON.parse(json) as { version?: number; keys?: Record<string, unknown> };
    const keysResult = parseBackupKeys(parsed);
    if ("error" in keysResult) return keysResult;
    const keys = Object.keys(keysResult.keys).filter(isBackupKeyAllowed).sort();
    return { keys };
  } catch {
    return { error: "Failed to parse import file." };
  }
}

export function parseBackupKeys(
  parsed: { version?: number; keys?: Record<string, unknown> },
): { version: number; keys: Record<string, string | null> } | { error: string } {
  const version = parsed.version;
  if (version !== 2 && version !== 3) {
    return { error: "Unsupported export version." };
  }
  if (!parsed.keys || typeof parsed.keys !== "object") {
    return { error: "Invalid export format." };
  }
  const keys: Record<string, string | null> = {};
  for (const [key, value] of Object.entries(parsed.keys)) {
    if (value !== null && typeof value !== "string") {
      return { error: "Invalid export format." };
    }
    keys[key] = value === null ? null : value;
  }
  return { version, keys };
}

function validateBackupKeys(
  keys: Record<string, string | null>,
): { ok: true } | { error: string } {
  for (const key of Object.keys(keys)) {
    if (isQuarantineStorageKey(key)) {
      return { error: `Quarantine storage key cannot be imported: ${key}` };
    }
    if (!isManagedStorageKey(key)) {
      return { error: `Unsupported storage key: ${key}` };
    }
    if (!isKnownStorageKey(key)) {
      return { error: `Unknown storage key: ${key}` };
    }
  }
  return { ok: true };
}

export function exportManagedStorage(storage: Storage = localStorage): string {
  const keys: Record<string, string | null> = {};
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key && isBackupKeyAllowed(key)) {
      keys[key] = storage.getItem(key);
    }
  }
  return JSON.stringify(
    {
      version: BACKUP_FORMAT_VERSION,
      exportedAt: new Date().toISOString(),
      keys,
    },
    null,
    2,
  );
}

export function restoreManagedStorageBackup(
  json: string,
  storage: Storage = localStorage,
): BackupRestoreResult {
  let parsed: { version?: number; keys?: Record<string, unknown> };
  try {
    parsed = JSON.parse(json) as { version?: number; keys?: Record<string, unknown> };
  } catch {
    return { success: false, error: "Failed to parse import file." };
  }

  const keysResult = parseBackupKeys(parsed);
  if ("error" in keysResult) return { success: false, error: keysResult.error };

  const validation = validateBackupKeys(keysResult.keys);
  if ("error" in validation) return { success: false, error: validation.error };

  const preRestoreSnapshot = collectBackupAllowedSnapshot(storage);

  const report: BackupImportReport = {
    restored: [],
    skipped: [],
    removed: [],
    clearedOrphans: [],
    missingExpected: listMissingExpectedBackupKeys(keysResult.keys),
    formatVersion: keysResult.version,
    versionNote:
      keysResult.version < BACKUP_FORMAT_VERSION
        ? `Imported backup format v${keysResult.version}; current export is v${BACKUP_FORMAT_VERSION}.`
        : undefined,
  };

  for (const [key] of Object.entries(keysResult.keys)) {
    if (!isBackupKeyAllowed(key)) {
      report.skipped.push(key);
    }
  }

  const keysToApply = Object.entries(keysResult.keys).filter(([key]) =>
    isBackupKeyAllowed(key),
  );

  const orphanKeys: string[] = [];
  for (const key of Object.keys(preRestoreSnapshot)) {
    if (!(key in keysResult.keys)) orphanKeys.push(key);
  }

  const perKeySnapshot: Record<string, string | null> = {};
  for (const [key] of keysToApply) {
    perKeySnapshot[key] = storage.getItem(key);
  }

  try {
    for (const [key, value] of keysToApply) {
      if (value === null) {
        storage.removeItem(key);
        report.removed.push(key);
      } else {
        storage.setItem(key, value);
        report.restored.push(key);
      }
    }
    for (const key of orphanKeys) {
      storage.removeItem(key);
      report.clearedOrphans.push(key);
    }
  } catch (err) {
    rollbackManagedStorageSnapshot(storage, preRestoreSnapshot);
    const message = err instanceof Error ? err.message : "Storage write failed.";
    return {
      success: false,
      error: message,
      importReport: report,
      preRestoreSnapshot,
    };
  }

  return {
    success: true,
    importReport: report,
    progressRaw: storage.getItem(V2_STORAGE_KEY),
    preRestoreSnapshot,
  };
}

/** Removes only progress-related keys (reset progress), not preferences/notes/etc. */
export function clearProgressStorage(storage: Storage = localStorage): void {
  const keysToRemove: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key && isProgressStorageKey(key)) keysToRemove.push(key);
  }
  for (const key of keysToRemove) storage.removeItem(key);
}

export function clearManagedStorage(storage: Storage = localStorage): void {
  const keysToRemove: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key && isManagedStorageKey(key)) keysToRemove.push(key);
  }
  for (const key of keysToRemove) storage.removeItem(key);
}

/** Trigger a managed-storage JSON download (Settings + error boundary recovery). */
export function downloadManagedBackupFile(storage: Storage = localStorage): void {
  try {
    const json = exportManagedStorage(storage);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `simplework-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  } catch {
    /* best effort */
  }
}
