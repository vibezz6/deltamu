"use client";

import { useState } from "react";
import { Download, RotateCcw, Upload } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { createInitialState } from "./mastery";
import {
  exportDeltaMuBackupJson,
  mergeDeltaMuStates,
  parseDeltaMuBackupJson,
  resetLocalDeltaMuState,
} from "./storage";
import { getDailyStats } from "./taskFeed";
import { useDeltaMuState } from "./useDeltaMuState";

/**
 * DeltaMu device backup (Export JSON / Import JSON / two-step Reset) inside Settings.
 */
export function DeltaMuBackupSection() {
  const { state, ready, commitState } = useDeltaMuState();
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const stats = getDailyStats(state);

  const handleExport = () => {
    setErrorMessage(null);
    const json = exportDeltaMuBackupJson(state);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `deltamu-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setStatusMessage("Exported your DeltaMu progress backup.");
  };

  const handleImport = async (file: File | undefined) => {
    setErrorMessage(null);
    setStatusMessage(null);
    if (!file) return;
    try {
      const parsed = parseDeltaMuBackupJson(JSON.parse(await file.text()));
      if (!parsed) {
        setErrorMessage("That file is not a valid DeltaMu backup.");
        return;
      }
      const merged = mergeDeltaMuStates(state, parsed);
      commitState(merged, parsed.events);
      const nextStats = getDailyStats(merged);
      setStatusMessage(
        `Restored backup (${nextStats.masteredCount}/${nextStats.totalNodes} mastered, ${nextStats.totalXp} XP).`,
      );
    } catch {
      setErrorMessage("Could not read that JSON file.");
    }
  };

  const handleReset = () => {
    const fresh = resetLocalDeltaMuState();
    commitState({ ...createInitialState(), ...fresh }, [], { replace: true });
    setConfirmReset(false);
    setErrorMessage(null);
    setStatusMessage("DeltaMu progress on this device has been reset.");
  };

  return (
    <div className="os-frame space-y-4 p-4">
      <div>
        <p className="text-sm font-medium text-[var(--ink)]">
          DeltaMu math progress
        </p>
        <p className="tabular mt-1 text-sm leading-relaxed text-[var(--muted)]">
          {ready
            ? `${stats.masteredCount} / ${stats.totalNodes} concepts mastered · ${stats.totalXp} total XP · ${state.events.length} problems logged.`
            : "Loading your DeltaMu progress…"}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="secondary" size="sm" onClick={handleExport}>
          <Download className="h-4 w-4" aria-hidden />
          Export DeltaMu backup
        </Button>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => document.getElementById("deltamu-import-file")?.click()}
        >
          <Upload className="h-4 w-4" aria-hidden />
          Import backup
        </Button>

        <input
          id="deltamu-import-file"
          type="file"
          accept="application/json"
          className="sr-only"
          onChange={(e) => {
            void handleImport(e.target.files?.[0]);
            e.target.value = "";
          }}
        />

        {!confirmReset ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setConfirmReset(true);
              setStatusMessage(null);
            }}
            className="text-[var(--muted)] hover:text-[var(--warn)]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden />
            Reset progress
          </Button>
        ) : (
          <div className="inline-flex flex-wrap items-center gap-2 rounded-[var(--radius)] border border-[var(--warn)] bg-[var(--bg)] px-3 py-1">
            <span className="text-xs text-[var(--ink)]">Erase device progress?</span>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-10 items-center rounded-[var(--radius)] px-2.5 text-xs font-semibold text-[var(--warn)] hover:bg-[var(--surface)]"
            >
              Confirm reset
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="inline-flex min-h-10 items-center rounded-[var(--radius)] px-2.5 text-xs text-[var(--muted)] hover:text-[var(--ink)]"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {statusMessage ? (
        <p role="status" className="text-xs leading-relaxed text-[var(--ok)]">
          {statusMessage}
        </p>
      ) : null}

      {errorMessage ? (
        <p role="alert" className="text-xs leading-relaxed text-[var(--warn)]">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
