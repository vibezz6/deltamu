"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { isScratchPaper, type ScratchPaper } from "./scratchpad";

/** Separate from mastery state (`deltamu_state_v1`). */
export const DELTAMU_WORKBENCH_KEY = "deltamu_workbench_v1";

export interface WorkbenchPrefs {
  open: boolean;
  paper: ScratchPaper;
}

export const DEFAULT_WORKBENCH_PREFS: WorkbenchPrefs = {
  open: false,
  paper: "blank",
};

export interface WorkbenchStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function defaultStorage(): WorkbenchStorage | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

function sanitizeWorkbenchPrefs(value: unknown): WorkbenchPrefs {
  if (!value || typeof value !== "object") return { ...DEFAULT_WORKBENCH_PREFS };
  const record = value as Record<string, unknown>;
  return {
    open: record.open === true,
    paper: isScratchPaper(record.paper) ? record.paper : "blank",
  };
}

/** SSR and a missing/corrupt store both return the closed blank default. */
export function readWorkbenchPrefs(
  storage: WorkbenchStorage | null = defaultStorage(),
): WorkbenchPrefs {
  if (!storage) return { ...DEFAULT_WORKBENCH_PREFS };
  try {
    const raw = storage.getItem(DELTAMU_WORKBENCH_KEY);
    if (!raw) return { ...DEFAULT_WORKBENCH_PREFS };
    return sanitizeWorkbenchPrefs(JSON.parse(raw) as unknown);
  } catch {
    return { ...DEFAULT_WORKBENCH_PREFS };
  }
}

export function writeWorkbenchPrefs(
  prefs: WorkbenchPrefs,
  storage: WorkbenchStorage | null = defaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(
      DELTAMU_WORKBENCH_KEY,
      JSON.stringify({
        open: prefs.open === true,
        paper: isScratchPaper(prefs.paper) ? prefs.paper : "blank",
      }),
    );
  } catch {
    // Private mode, quota, or blocked storage should not take the page down.
  }
}

export interface WorkbenchPrefsApi {
  open: boolean;
  paper: ScratchPaper;
  hydrated: boolean;
  setOpen: (open: boolean) => void;
  setPaper: (paper: ScratchPaper) => void;
  toggleOpen: () => void;
}

/**
 * First render (SSR and the matching CSR pass) is always the default.
 * Saved choices load in an effect, and defaults are never written first.
 */
export function useWorkbenchPrefs(): WorkbenchPrefsApi {
  const [prefs, setPrefs] = useState<WorkbenchPrefs>(DEFAULT_WORKBENCH_PREFS);
  const [hydrated, setHydrated] = useState(false);
  const hydratedRef = useRef(false);
  const dirtyRef = useRef(false);

  useEffect(() => {
    if (!dirtyRef.current) {
      setPrefs(readWorkbenchPrefs());
    } else {
      setPrefs((current) => {
        writeWorkbenchPrefs(current);
        return current;
      });
    }
    hydratedRef.current = true;
    setHydrated(true);
  }, []);

  const update = useCallback((patch: Partial<WorkbenchPrefs>) => {
    dirtyRef.current = true;
    setPrefs((current) => {
      const next: WorkbenchPrefs = {
        open: patch.open ?? current.open,
        paper: patch.paper ?? current.paper,
      };
      if (next.open === current.open && next.paper === current.paper) return current;
      if (hydratedRef.current) writeWorkbenchPrefs(next);
      return next;
    });
  }, []);

  const setOpen = useCallback((open: boolean) => update({ open }), [update]);
  const setPaper = useCallback((paper: ScratchPaper) => update({ paper }), [update]);
  const toggleOpen = useCallback(() => {
    dirtyRef.current = true;
    setPrefs((current) => {
      const next: WorkbenchPrefs = { ...current, open: !current.open };
      if (hydratedRef.current) writeWorkbenchPrefs(next);
      return next;
    });
  }, []);

  return {
    open: prefs.open,
    paper: prefs.paper,
    hydrated,
    setOpen,
    setPaper,
    toggleOpen,
  };
}
