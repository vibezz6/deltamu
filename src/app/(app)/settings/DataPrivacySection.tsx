"use client";

import { useEffect, useState, useTransition } from "react";
import { Download, History, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import {
  applyBackup,
  collectBackup,
  parseBackup,
} from "@/features/prep/backup";
import { DeltaMuBackupSection } from "@/features/deltamu/DeltaMuBackupSection";
import {
  deleteAccountAction,
  exportMyDataAction,
} from "./actions";

interface DataPrivacySectionProps {
  configured: boolean;
  signedIn: boolean;
}

/** The phrase the owner must type to arm the delete button. */
const CONFIRM_PHRASE = "delete";

/**
 * Data & privacy controls: export every owned row as JSON, and a clearly
 * destructive, double-confirmed account deletion. Both no-op politely until a
 * project is connected and someone is signed in — the unconfigured page shows
 * the controls disabled with a calm explanation rather than hiding them.
 */
export function DataPrivacySection({
  configured,
  signedIn,
}: DataPrivacySectionProps) {
  const live = configured && signedIn;

  const [busy, startExport] = useTransition();
  const [exportError, setExportError] = useState<string | null>(null);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, startDelete] = useTransition();
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [importError, setImportError] = useState<string | null>(null);
  const [imported, setImported] = useState(false);
  // Client-only state — SSR renders null to avoid a hydration mismatch.
  const [backupAge, setBackupAge] = useState<number | null>(null);

  function readBackupAge(): number | null {
    try {
      const raw = window.localStorage.getItem("prep_last_backup");
      if (!raw) return null;
      const then = Number(raw);
      if (!Number.isFinite(then)) return null;
      return Math.floor((Date.now() - then) / 86_400_000);
    } catch {
      return null;
    }
  }

  useEffect(() => {
    setBackupAge(readBackupAge());
  }, []);

  function readCookies(): Record<string, string> {
    const out: Record<string, string> = {};
    try {
      for (const part of document.cookie.split(";")) {
        const idx = part.indexOf("=");
        if (idx === -1) continue;
        const name = part.slice(0, idx).trim();
        if (name) out[name] = decodeURIComponent(part.slice(idx + 1).trim());
      }
    } catch {
      /* private mode */
    }
    return out;
  }

  function handleDeviceExport() {
    const doc = collectBackup(window.localStorage, readCookies);
    try {
      window.localStorage.setItem("prep_last_backup", String(Date.now()));
    } catch {
      /* quota */
    }
    setBackupAge(0);
    const blob = new Blob([JSON.stringify(doc, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `prep-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  async function handleDeviceImport(file: File | undefined) {
    setImportError(null);
    setImported(false);
    if (!file) return;
    try {
      const doc = parseBackup(JSON.parse(await file.text()));
      if (!doc) {
        setImportError("That file is not a Prep backup.");
        return;
      }
      applyBackup(doc, window.localStorage, (name, value) => {
        document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=31536000; SameSite=Lax`;
      });
      setImported(true);
    } catch {
      setImportError("Could not read that file.");
    }
  }

  function handleExport() {
    setExportError(null);
    startExport(async () => {
      const result = await exportMyDataAction();
      if (!result.ok || !result.json) {
        setExportError(result.error ?? "Couldn’t export your data just now.");
        return;
      }
      const blob = new Blob([result.json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = result.filename ?? "prep-export.json";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    });
  }

  function handleDelete() {
    setDeleteError(null);
    startDelete(async () => {
      // On success the server action redirects home; only errors return here.
      const result = await deleteAccountAction();
      if (!result.ok) {
        setDeleteError(result.error ?? "Couldn’t delete your account just now.");
      }
    });
  }

  const armed = confirmText.trim().toLowerCase() === CONFIRM_PHRASE;

  return (
    <div className="space-y-8">
      <DeltaMuBackupSection />

      {/* This-device backup (Classic Prep) */}
      <div className="space-y-3 border-t border-[var(--hairline)] pt-6">
        <div>
          <p className="text-sm font-medium text-[var(--ink)]">Back up Classic Desk &amp; Notebook</p>
          <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
            Download your Prep progress, notes, and pins as one JSON file —
            then import it on another browser to pick up where you left off.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={handleDeviceExport}>
            <Download className="h-4 w-4" aria-hidden />
            Export backup
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => document.getElementById("prep-import-file")?.click()}
          >
            <Upload className="h-4 w-4" aria-hidden />
            Import backup
          </Button>
          <input
            id="prep-import-file"
            type="file"
            accept="application/json"
            className="sr-only"
            onChange={(event) => {
              void handleDeviceImport(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </div>
        {backupAge === null ? (
          <p className="text-xs leading-relaxed text-[var(--muted)]" aria-live="polite">
            <History className="mr-1 inline h-3.5 w-3.5" aria-hidden />
            No backup yet — export one before paper week starts.
          </p>
        ) : backupAge >= 7 ? (
          <p className="text-xs leading-relaxed text-[var(--muted)]" aria-live="polite">
            <History className="mr-1 inline h-3.5 w-3.5" aria-hidden />
            Last backup {backupAge} days ago. Export a fresh one.
          </p>
        ) : (
          <p className="text-xs leading-relaxed text-[var(--muted)]" aria-live="polite">
            <History className="mr-1 inline h-3.5 w-3.5" aria-hidden />
            Backed up {backupAge === 0 ? "today" : `${backupAge}d ago`}. This device only — no cloud.
          </p>
        )}
        {imported ? (
          <p className="text-xs leading-relaxed text-[var(--muted)]" aria-live="polite">
            Backup restored on this device. Refresh Today to see it.
          </p>
        ) : null}
        {importError ? (
          <p
            role="alert"
            className="text-xs leading-relaxed text-[var(--warn)]"
          >
            {importError}
          </p>
        ) : null}
      </div>

      {/* Export */}
      <div className="space-y-3 border-t border-[var(--hairline)] pt-6">
        <div>
          <p className="text-sm font-medium text-[var(--ink)]">Export my data</p>
          <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
            Download everything tied to your account — progress, notes, and
            activity — as a single JSON file. It&rsquo;s yours.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={handleExport}
          loading={busy}
          disabled={!live || busy}
        >
          <Download className="h-4 w-4" aria-hidden />
          Export my data
        </Button>
        {!live ? (
          <p className="text-xs leading-relaxed text-[var(--muted)]">
            Available once a project is connected and you&rsquo;re signed in.
          </p>
        ) : null}
        {exportError ? (
          <p
            role="alert"
            className="text-xs leading-relaxed text-[var(--warn)]"
          >
            {exportError}
          </p>
        ) : null}
      </div>

      {/* Delete */}
      <div className="space-y-3 border-t border-[var(--hairline)] pt-6">
        <div>
          <p className="text-sm font-medium text-[var(--ink)]">Delete account</p>
          <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
            Permanently remove your account and all of its data. This cannot be
            undone.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => {
            setConfirmText("");
            setDeleteError(null);
            setConfirmOpen(true);
          }}
          disabled={!live}
          className="border-[var(--warn)]/40 text-[var(--warn)] hover:border-[var(--warn)] hover:bg-[color-mix(in_srgb,var(--warn)_8%,transparent)] hover:text-[var(--warn)]"
        >
          <Trash2 className="h-4 w-4" aria-hidden />
          Delete account
        </Button>
        {!live ? (
          <p className="text-xs leading-relaxed text-[var(--muted)]">
            Available once a project is connected and you&rsquo;re signed in.
          </p>
        ) : null}
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => {
          if (!deleting) setConfirmOpen(false);
        }}
        labelledBy="delete-account-title"
      >
        <h2
          id="delete-account-title"
          className="text-lg font-semibold text-[var(--ink)]"
        >
          Delete your account?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
          This permanently erases your progress, notes, and activity.
          There&rsquo;s no undo. Type{" "}
          <span className="font-mono text-[var(--ink)]">{CONFIRM_PHRASE}</span>{" "}
          to confirm.
        </p>

        <div className="mt-4">
          <Field label={`Type "${CONFIRM_PHRASE}" to confirm`}>
            {(id) => (
              <Input
                id={id}
                value={confirmText}
                onChange={(event) => setConfirmText(event.target.value)}
                placeholder={CONFIRM_PHRASE}
                autoComplete="off"
                disabled={deleting}
                invalid={Boolean(deleteError)}
              />
            )}
          </Field>
        </div>

        {deleteError ? (
          <p
            role="alert"
            className="mt-3 text-xs leading-relaxed text-[var(--warn)]"
          >
            {deleteError}
          </p>
        ) : null}

        <div className="mt-6 flex items-center justify-end gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setConfirmOpen(false)}
            disabled={deleting}
          >
            Keep my account
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleDelete}
            loading={deleting}
            disabled={!armed || deleting}
            className="border-[var(--warn)] bg-[var(--warn)] text-[var(--accent-fg)] hover:opacity-90 disabled:border-[var(--hairline)] disabled:bg-[var(--bg)] disabled:text-[var(--muted)]"
          >
            Delete permanently
          </Button>
        </div>
      </Modal>

      <p className="border-t border-[var(--hairline)] pt-6 text-sm leading-relaxed text-[var(--muted)]">
        We never sell your data. No ads, no trackers-for-hire — your study habits
        stay yours.
      </p>
    </div>
  );
}
