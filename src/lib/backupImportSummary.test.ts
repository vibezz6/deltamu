import { describe, expect, it } from "vitest";
import { formatBackupImportReport } from "@/lib/backupImportSummary";
import type { BackupImportReport } from "@/lib/backupFormat";

function baseReport(overrides: Partial<BackupImportReport> = {}): BackupImportReport {
  return {
    restored: [],
    skipped: [],
    removed: [],
    clearedOrphans: [],
    missingExpected: [],
    formatVersion: 3,
    ...overrides,
  };
}

describe("formatBackupImportReport", () => {
  it("formats a simple restore headline and key list", () => {
    const summary = formatBackupImportReport(
      baseReport({ restored: ["learnv2_progress", "learnv2_preferences"] }),
    );
    expect(summary.headline).toBe("Import complete — restored 2 keys.");
    expect(summary.restoredLine).toBe("Restored: learnv2_progress, learnv2_preferences");
    expect(summary.skippedLine).toBeNull();
    expect(summary.missingLine).toBeNull();
    expect(summary.reloadNote).toMatch(/Reloading/);
  });

  it("truncates long restored key lists", () => {
    const summary = formatBackupImportReport(
      baseReport({
        restored: ["a", "b", "c", "d", "e"],
      }),
    );
    expect(summary.restoredLine).toBe("Restored: a, b, c +2 more");
  });

  it("includes skipped, missing, and version notes", () => {
    const summary = formatBackupImportReport(
      baseReport({
        restored: ["learnv2_progress"],
        skipped: ["learnv2_focus_session_v1"],
        missingExpected: ["learnv2_preferences"],
        versionNote: "Imported backup format v2; current export is v3.",
      }),
    );
    expect(summary.skippedLine).toContain("learnv2_focus_session_v1");
    expect(summary.missingLine).toContain("learnv2_preferences");
    expect(summary.versionNote).toMatch(/format v2/);
  });

  it("handles zero restores", () => {
    const summary = formatBackupImportReport(baseReport());
    expect(summary.headline).toBe("Import complete — no keys were restored.");
    expect(summary.restoredLine).toBeNull();
  });
});
