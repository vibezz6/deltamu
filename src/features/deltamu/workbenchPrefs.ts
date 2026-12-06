"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { isScratchPaper, type ScratchPaper } from "./scratchpad";

/** Separate from mastery state (`deltamu_state_v1`). */
export const DELTAMU_WORKBENCH_KEY = "deltamu_workbench_v1";

export type WorkbenchTab = "draw" | "steps" | "tools" | "reference";

export interface WorkbenchPrefs {
  open: boolean;
  paper: ScratchPaper;
  tab: WorkbenchTab;
}

export const DEFAULT_WORKBENCH_PREFS: WorkbenchPrefs = {
  open: false,
  paper: "blank",
  tab: "draw",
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
    tab:
      record.tab === "steps" || record.tab === "tools" || record.tab === "reference"
        ? record.tab
        : "draw",
  };
}

/** Draw stays `{ open, paper }` so older saves and the Draw tab keep the same JSON. */
function workbenchPrefsJson(prefs: WorkbenchPrefs): string {
  const stored: { open: boolean; paper: ScratchPaper; tab?: Exclude<WorkbenchTab, "draw"> } = {
    open: prefs.open === true,
    paper: isScratchPaper(prefs.paper) ? prefs.paper : "blank",
  };
  if (prefs.tab !== "draw") stored.tab = prefs.tab;
  return JSON.stringify(stored);
}

/**
 * Reference is a visual fallback only. A saved `"reference"` tab stays in storage
 * when the surface has no reference node (diagnostic); the drawer just shows Draw.
 */
export function resolveWorkbenchTab(
  tab: WorkbenchTab,
  referenceAvailable: boolean,
): WorkbenchTab {
  if (tab === "reference" && !referenceAvailable) return "draw";
  return tab;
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
    storage.setItem(DELTAMU_WORKBENCH_KEY, workbenchPrefsJson(prefs));
  } catch {
    // Private mode, quota, or blocked storage should not take the page down.
  }
}

export interface WorkbenchPrefsApi {
  open: boolean;
  paper: ScratchPaper;
  tab: WorkbenchTab;
  hydrated: boolean;
  setOpen: (open: boolean) => void;
  setPaper: (paper: ScratchPaper) => void;
  setTab: (tab: WorkbenchTab) => void;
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
        tab: patch.tab ?? current.tab,
      };
      if (
        next.open === current.open &&
        next.paper === current.paper &&
        next.tab === current.tab
      ) {
        return current;
      }
      if (hydratedRef.current) writeWorkbenchPrefs(next);
      return next;
    });
  }, []);

  const setOpen = useCallback((open: boolean) => update({ open }), [update]);
  const setPaper = useCallback((paper: ScratchPaper) => update({ paper }), [update]);
  const setTab = useCallback((tab: WorkbenchTab) => update({ tab }), [update]);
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
    tab: prefs.tab,
    hydrated,
    setOpen,
    setPaper,
    setTab,
    toggleOpen,
  };
}
