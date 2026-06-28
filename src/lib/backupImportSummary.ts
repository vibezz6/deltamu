import type { BackupImportReport } from "@/lib/backupFormat";

export interface BackupImportSummary {
  headline: string;
  restoredLine: string | null;
  clearedOrphansLine: string | null;
  skippedLine: string | null;
  missingLine: string | null;
  versionNote: string | null;
  reloadNote: string;
}

function formatKeyList(keys: string[]): string {
  if (keys.length === 0) return "";
  if (keys.length <= 3) return keys.join(", ");
  return `${keys.slice(0, 3).join(", ")} +${keys.length - 3} more`;
}

export function formatBackupImportReport(
  report: BackupImportReport,
  options?: { reloadRequired?: boolean },
): BackupImportSummary {
  const reloadRequired = options?.reloadRequired ?? true;
  const restoredCount = report.restored.length;
  const skippedCount = report.skipped.length;
  const clearedCount = report.clearedOrphans.length;
  const missingCount = report.missingExpected.length;

  const headline =
    restoredCount === 0
      ? "Import complete — no keys were restored."
      : `Import complete — restored ${restoredCount} key${restoredCount === 1 ? "" : "s"}.`;

  return {
    headline,
    restoredLine:
      restoredCount > 0
        ? `Restored: ${formatKeyList(report.restored)}`
        : null,
    clearedOrphansLine:
      clearedCount > 0
        ? `Removed local keys not in backup: ${formatKeyList(report.clearedOrphans)}`
        : null,
    skippedLine:
      skippedCount > 0
        ? `Skipped (not included in backups): ${formatKeyList(report.skipped)}`
        : null,
    missingLine:
      missingCount > 0
        ? `Missing expected keys: ${report.missingExpected.join(", ")}`
        : null,
    versionNote: report.versionNote ?? null,
    reloadNote: reloadRequired
      ? "Reloading so every store picks up restored data…"
      : "All stores updated.",
  };
}
