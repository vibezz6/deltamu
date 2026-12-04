"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { createInitialState } from "./mastery";
import {
  clearLocalDeltaMuStorage,
  pullDeltaMuFromCloud,
  pushDeltaMuToCloud,
  readLocalDeltaMuState,
  writeLocalDeltaMuState,
} from "./storage";
import type { DeltaMuState, StudyEvent } from "./types";

export type CloudSyncState = "checking" | "local" | "cloud" | "syncing";

export interface DeltaMuContextValue {
  state: DeltaMuState;
  ready: boolean;
  syncMode: CloudSyncState;
  commitState: (
    next: DeltaMuState,
    newEvents?: StudyEvent[],
    options?: { replace?: boolean },
  ) => void;
  resetForSignOut: () => void;
}

export const DeltaMuContext = createContext<DeltaMuContextValue | null>(null);

export function useProvideDeltaMuState(disabled = false): DeltaMuContextValue {
  const [state, setState] = useState<DeltaMuState>(() => createInitialState());
  const [ready, setReady] = useState(false);
  const [syncMode, setSyncMode] = useState<CloudSyncState>("checking");
  const isAuthenticatedRef = useRef(false);

  useEffect(() => {
    if (disabled) return;
    const local = readLocalDeltaMuState();
    setState(local);
    setReady(true);

    let cancelled = false;
    pullDeltaMuFromCloud().then(({ authenticated, state: merged }) => {
      if (cancelled) return;
      isAuthenticatedRef.current = authenticated;
      setState(merged);
      setSyncMode(authenticated ? "cloud" : "local");
    });

    return () => {
      cancelled = true;
    };
  }, [disabled]);

  const commitState = useCallback(
    (
      next: DeltaMuState,
      newEvents: StudyEvent[] = [],
      options: { replace?: boolean } = {},
    ) => {
      setState(next);
      writeLocalDeltaMuState(next);
      if (isAuthenticatedRef.current) {
        setSyncMode("syncing");
        pushDeltaMuToCloud(next, newEvents, options).then((res) => {
          isAuthenticatedRef.current = res.authenticated;
          setSyncMode(res.authenticated ? "cloud" : "local");
        });
      }
    },
    [],
  );

  const resetForSignOut = useCallback(() => {
    clearLocalDeltaMuStorage();
    isAuthenticatedRef.current = false;
    setState(createInitialState());
    setSyncMode("local");
  }, []);

  return { state, ready, syncMode, commitState, resetForSignOut };
}

export function DeltaMuProvider({ children }: { children: React.ReactNode }) {
  const value = useProvideDeltaMuState(false);
  return (
    <DeltaMuContext.Provider value={value}>{children}</DeltaMuContext.Provider>
  );
}

export function useOptionalDeltaMuContext(): DeltaMuContextValue | null {
  return useContext(DeltaMuContext);
}
