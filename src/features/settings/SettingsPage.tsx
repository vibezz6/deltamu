import { useRef, useState } from "react";
import { CheckCircle2, Download, TriangleAlert, Upload } from "lucide-react";
import {
  Button,
  Card,
  Field,
  PageContainer,
  PageHeader,
  Section,
  Splitter,
  Toolbar,
} from "@/components/ui";
import { ImportOverwriteConfirm } from "@/components/ImportOverwriteConfirm";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { listBackupRestoreKeys, type BackupImportReport } from "@/lib/backupFormat";
import { formatBackupImportReport } from "@/lib/backupImportSummary";
import { usePreferences } from "@/stores/preferences";
import { useProgress } from "@/stores/progress";
import {
  BACKUP_EXCLUDED_OPENROUTER_KEYS,
  BACKUP_STORAGE_PREFIXES,
} from "@/lib/storageRegistry";
import { isSoundEnabled, setSoundEnabled } from "@/stores/sound";
import { formatAppVersion } from "@/lib/version";
import { STEMFocusPicker } from "@/features/stem/STEMFocusPicker";
import { trackStudyEvent } from "@/lib/analytics";
import { getDaysSinceBackup, isBackupOverdue, markBackupDone } from "@/lib/backupReminder";
import { cn } from "@/lib/cn";

export function SettingsPage() {
  const theme = usePreferences((s) => s.theme);
  const setTheme = usePreferences((s) => s.setTheme);
  const learnv3 = usePreferences((s) => s.learnv3);
  const setLearnv3 = usePreferences((s) => s.setLearnv3);
  const exportData = useProgress((s) => s.exportData);
  const importData = useProgress((s) => s.importData);
  const resetProgress = useProgress((s) => s.resetProgress);
  const [message, setMessage] = useState<string | null>(null);
  const [importSummary, setImportSummary] = useState<BackupImportReport | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [pendingImport, setPendingImport] = useState<{ json: string; keys: string[] } | null>(null);
  const [soundOn, setSoundOn] = useState(isSoundEnabled);
  const [backupTick, setBackupTick] = useState(0);
  const hasProgress = useProgress(
    (s) => s.data.totalXp > 0 || Object.keys(s.data.nodes).length > 0,
  );
  const fileRef = useRef<HTMLInputElement>(null);

  void backupTick; // recompute backup status after an export
  const daysSinceBackup = getDaysSinceBackup();
  const backupOverdue = hasProgress && isBackupOverdue();

  const handleExport = () => {
    const json = exportData();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `simplework-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    markBackupDone();
    trackStudyEvent("backup_export");
    setBackupTick((t) => t + 1);
    setMessage("Progress exported. Keep the file somewhere safe.");
  };

  const handleImportFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const json = String(reader.result ?? "");
      const parsed = listBackupRestoreKeys(json);
      if ("error" in parsed) {
        setMessage(parsed.error);
        return;
      }
      if (parsed.keys.length === 0) {
        setMessage("No restorable keys found in that file.");
        return;
      }
      setPendingImport({ json, keys: parsed.keys });
    };
    reader.readAsText(file);
  };

  const applyPendingImport = () => {
    if (!pendingImport) return;
    const result = importData(pendingImport.json);
    setPendingImport(null);
    if (result.success) {
      setImportSummary(result.importReport ?? null);
      setMessage(null);
      if (result.reloadRequired) setTimeout(() => window.location.reload(), 500);
    } else {
      setImportSummary(null);
      setMessage(result.error ?? "Import failed.");
    }
  };

  return (
    <PageContainer size="md" className="space-y-7">
      <PageHeader
        title="Settings"
        subtitle="Theme, focus track, and backups — all stored locally on this device."
      />

      {message ? (
        <Card variant="quiet" density="compact" className="min-w-0 text-sm text-[var(--accent)]">
          {message}
        </Card>
      ) : null}

      {importSummary ? (
        <Card
          variant="quiet"
          density="compact"
          className="min-w-0 border border-[var(--success-border)] bg-[var(--success-bg)] text-sm text-[var(--text)]"
        >
          {(() => {
            const summary = formatBackupImportReport(importSummary);
            return (
              <div className="space-y-1">
                <div className="flex items-start gap-2">
                  <CheckCircle2
                    size={15}
                    className="mt-0.5 shrink-0 text-[var(--success)]"
                    aria-hidden
                  />
                  <div className="min-w-0 space-y-1">
                    <p className="font-medium text-[var(--text-heading)]">{summary.headline}</p>
                    {summary.restoredLine ? (
                      <p className="text-xs text-[var(--text-muted)]">{summary.restoredLine}</p>
                    ) : null}
                    {summary.clearedOrphansLine ? (
                      <p className="text-xs text-[var(--text-muted)]">{summary.clearedOrphansLine}</p>
                    ) : null}
                    {summary.skippedLine ? (
                      <p className="text-xs text-[var(--text-muted)]">{summary.skippedLine}</p>
                    ) : null}
                    {summary.missingLine ? (
                      <p className="text-xs text-[var(--text-muted)]">{summary.missingLine}</p>
                    ) : null}
                    {summary.versionNote ? (
                      <p className="text-xs text-[var(--text-muted)]">{summary.versionNote}</p>
                    ) : null}
                    <p className="text-xs text-[var(--text-subtle)]">{summary.reloadNote}</p>
                  </div>
                </div>
              </div>
            );
          })()}
        </Card>
      ) : null}

      {/* ─────────────── Focus track ─────────────── */}
      <Section
        eyebrow="Interface"
        title="STEM Foundations Focus"
        description="Choose Math, CS, or Science focus for the self-contained relearn lessons in Simple mode. Pure text, no external links/videos."
        divider
      >
        <STEMFocusPicker compact />
      </Section>

      {/* ─────────────── Workspace ─────────────── */}
      <Section eyebrow="Workspace" title="Theme & sounds" divider>
        <Card variant="default" density="normal" className="min-w-0 space-y-4">
          <Field label="Theme" inline hint="Light, dark, or follow system.">
            {() => (
              <div className="flex flex-wrap gap-1.5">
                {(["dark", "light", "system"] as const).map((t) => (
                  <Button
                    key={t}
                    variant={theme === t ? "primary" : "secondary"}
                    size="sm"
                    onClick={() => setTheme(t)}
                  >
                    {t}
                  </Button>
                ))}
              </div>
            )}
          </Field>
          <div className="border-t border-[var(--rule)] pt-3">
            <Field label="Sounds" inline hint="Subtle audio for achievements and milestones.">
              {() => (
                <Button
                  variant={soundOn ? "primary" : "secondary"}
                  size="sm"
                  onClick={() => {
                    const next = !soundOn;
                    setSoundEnabled(next);
                    setSoundOn(next);
                  }}
                >
                  {soundOn ? "On" : "Off"}
                </Button>
              )}
            </Field>
          </div>
        </Card>
      </Section>

      {/* ─────────────── Experimental ─────────────── */}
      <Section
        eyebrow="Experimental"
        title="learnv3 bench"
        description="The reconceived Simple-Mode session shell, off by default. Toggle on to preview the work-in-progress."
        divider
      >
        <Card variant="default" density="normal" className="min-w-0">
          <Field
            label="learnv3"
            inline
            hint="Opt into the experimental Simple-Mode session bench."
          >
            {() => (
              <Button
                variant={learnv3 ? "primary" : "secondary"}
                size="sm"
                onClick={() => {
                  const next = !learnv3;
                  setLearnv3(next);
                  setMessage(next ? "learnv3 bench enabled." : "learnv3 bench disabled.");
                }}
              >
                {learnv3 ? "On" : "Off"}
              </Button>
            )}
          </Field>
        </Card>
      </Section>

      {/* ─────────────── Backup ─────────────── */}
      <Section eyebrow="Backup" title="Export & import" divider>
        <Card variant="default" density="normal" className="min-w-0 space-y-4">
          {backupOverdue ? (
            <div className="flex items-start gap-2 rounded-[var(--radius)] border border-[var(--warning-border)] bg-[var(--warning-bg)] px-3 py-2 text-sm text-[var(--text)]">
              <TriangleAlert size={15} className="mt-0.5 shrink-0 text-[var(--warning)]" aria-hidden />
              <span>
                {daysSinceBackup == null
                  ? "You haven't backed up yet."
                  : `Your last backup was ${daysSinceBackup} day${daysSinceBackup === 1 ? "" : "s"} ago.`}{" "}
                Export now so a cleared browser can't wipe your progress.
              </span>
            </div>
          ) : (
            <p className="text-xs text-[var(--text-subtle)]">
              {daysSinceBackup != null
                ? `Last backup: ${daysSinceBackup === 0 ? "today" : `${daysSinceBackup} day${daysSinceBackup === 1 ? "" : "s"} ago`}.`
                : hasProgress
                  ? "No backup recorded on this device yet."
                  : "Export after you have progress to save."}
            </p>
          )}
          <p className="text-sm text-[var(--text-muted)]">
            Backup every localStorage key whose name starts with{" "}
            {BACKUP_STORAGE_PREFIXES.map((prefix, index) => (
              <span key={prefix}>
                {index > 0 ? " or " : null}
                <code className="font-mono text-[11px]">{prefix}</code>
              </span>
            ))}
            . OpenRouter credentials are never included.
          </p>
          <details className="min-w-0 text-sm text-[var(--text-muted)]">
            <summary className="flex min-h-9 cursor-pointer touch-manipulation items-center font-medium text-[var(--text-heading)]">
              Included and excluded keys
            </summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
              <li>
                Included:{" "}
                {BACKUP_STORAGE_PREFIXES.map((prefix) => (
                  <code key={prefix} className="mr-1 font-mono text-[11px]">
                    {prefix}*
                  </code>
                ))}
              </li>
              <li>
                Excluded:{" "}
                {BACKUP_EXCLUDED_OPENROUTER_KEYS.map((key) => (
                  <code key={key} className="mr-1 font-mono text-[11px]">
                    {key}
                  </code>
                ))}
              </li>
              <li>After import, the page reloads automatically so every store reads restored data.</li>
            </ul>
          </details>
          <Toolbar>
            <Button onClick={handleExport}>
              <Download size={14} aria-hidden />
              Export progress
            </Button>
            <Button variant="secondary" onClick={() => fileRef.current?.click()}>
              <Upload size={14} aria-hidden />
              Import from file
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleImportFile(file);
                e.target.value = "";
              }}
            />
          </Toolbar>
        </Card>
      </Section>

      {/* ─────────────── Danger zone ─────────────── */}
      <Splitter label="Danger zone" tone="danger" />
      <Card
        variant="default"
        density="normal"
        className={cn(
          "min-w-0 space-y-3 border-[var(--danger-border)] bg-[var(--danger-bg)]",
        )}
      >
        <p className="eyebrow-mono text-[var(--danger-fg)]">Reset progress</p>
        <p className="text-sm text-[var(--text)]">
          Clears all Simplework progress data — streaks, completions, review schedules. Export first
          if you want a backup.
        </p>
        <Button tone="danger" variant="secondary" onClick={() => setShowResetConfirm(true)}>
          Reset all progress
        </Button>
      </Card>

      <ImportOverwriteConfirm
        open={!!pendingImport}
        title="Import progress backup?"
        keys={pendingImport?.keys ?? []}
        onConfirm={applyPendingImport}
        onCancel={() => setPendingImport(null)}
      />

      <ConfirmDialog
        open={showResetConfirm}
        title="Reset all progress?"
        message="This permanently clears your streaks, completions, and review schedules in Simplework. Preferences and notes are kept. This cannot be undone."
        confirmLabel="Reset progress"
        danger
        onConfirm={() => {
          resetProgress();
          setShowResetConfirm(false);
          setTimeout(() => window.location.reload(), 500);
        }}
        onCancel={() => setShowResetConfirm(false)}
      />

      <p className="pt-2 text-center font-mono text-[11px] text-[var(--text-subtle)]">
        Simplework {formatAppVersion()} · local-first, your data stays in this browser
      </p>
      <p className="text-center text-[11px] text-[var(--text-subtle)]">
        App updates install when you reload after the update banner appears.
      </p>
    </PageContainer>
  );
}
