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
  type PushSyncResult,
} from "./storage";
import type { DeltaMuState, StudyEvent } from "./types";

export type CloudSyncState = "checking" | "local" | "cloud" | "syncing" | "error";

export interface DeltaMuContextValue {
  state: DeltaMuState;
  ready: boolean;
  syncMode: CloudSyncState;
  commitState: (
    next: DeltaMuState,
    newEvents?: StudyEvent[],
    options?: { replace?: boolean },
  ) => void;
  retrySync: () => void;
  resetForSignOut: () => void;
}

export const DeltaMuContext = createContext<DeltaMuContextValue | null>(null);

export function useProvideDeltaMuState(disabled = false): DeltaMuContextValue {
  const [state, setState] = useState<DeltaMuState>(() => createInitialState(0));
  const [ready, setReady] = useState(false);
  const [syncMode, setSyncMode] = useState<CloudSyncState>("checking");
  const isAuthenticatedRef = useRef(false);
  const pendingRef = useRef<DeltaMuState | null>(null);
  const pendingOptionsRef = useRef<{ replace?: boolean }>({});
  const latestRef = useRef(state);
  const inFlightRef = useRef(false);
  latestRef.current = state;

  const applyPushResult = useCallback((result: PushSyncResult, sent: DeltaMuState) => {
    if (result === "synced") {
      pendingRef.current = null;
      setSyncMode("cloud");
      return;
    }
    if (result === "anonymous") {
      isAuthenticatedRef.current = false;
      pendingRef.current = null;
      setSyncMode("local");
      return;
    }
    if (result === "rejected") {
      pendingRef.current = null;
      setSyncMode("error");
      return;
    }
    pendingRef.current = sent;
    setSyncMode("error");
  }, []);

  const pushFullState = useCallback(
    async (target: DeltaMuState, options: { replace?: boolean }) => {
      if (!isAuthenticatedRef.current) {
        pendingRef.current = null;
        setSyncMode("local");
        return;
      }
      inFlightRef.current = true;
      setSyncMode("syncing");
      try {
        const result = await pushDeltaMuToCloud(target, target.events, options);
        applyPushResult(result, target);
      } catch {
        pendingRef.current = target;
        setSyncMode("error");
      } finally {
        inFlightRef.current = false;
      }
    },
    [applyPushResult],
  );

  useEffect(() => {
    if (disabled) return;
    const local = readLocalDeltaMuState();
    latestRef.current = local;
    setState(local);
    setReady(true);

    let cancelled = false;
    pullDeltaMuFromCloud()
      .then(({ authenticated, state: merged, pushResult }) => {
        if (cancelled) return;
        isAuthenticatedRef.current = authenticated;
        latestRef.current = merged;
        setState(merged);
        if (!authenticated || pushResult === "anonymous") {
          isAuthenticatedRef.current = false;
          pendingRef.current = null;
          setSyncMode("local");
          return;
        }
        if (pushResult === "unavailable") {
          pendingRef.current = merged;
          setSyncMode("error");
          return;
        }
        if (pushResult === "rejected") {
          pendingRef.current = null;
          setSyncMode("error");
          return;
        }
        pendingRef.current = null;
        setSyncMode("cloud");
      })
      .catch(() => {
        if (cancelled) return;
        pendingRef.current = null;
        setSyncMode("local");
      });

    return () => {
      cancelled = true;
    };
  }, [disabled]);

  useEffect(() => {
    if (disabled || typeof window === "undefined") return;
    const onOnline = () => {
      const pending = pendingRef.current;
      if (!isAuthenticatedRef.current || !pending || inFlightRef.current) return;
      void pushFullState(pending, pendingOptionsRef.current);
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [disabled, pushFullState]);

  const commitState = useCallback(
    (
      next: DeltaMuState,
      newEvents: StudyEvent[] = [],
      options: { replace?: boolean } = {},
    ) => {
      latestRef.current = next;
      setState(next);
      writeLocalDeltaMuState(next);
      if (!isAuthenticatedRef.current) return;
      pendingOptionsRef.current = options;
      inFlightRef.current = true;
      setSyncMode("syncing");
      pushDeltaMuToCloud(next, newEvents, options)
        .then((result) => {
          applyPushResult(result, next);
        })
        .catch(() => {
          pendingRef.current = next;
          setSyncMode("error");
        })
        .finally(() => {
          inFlightRef.current = false;
        });
    },
    [applyPushResult],
  );

  const retrySync = useCallback(() => {
    if (!isAuthenticatedRef.current) return;
    const target = pendingRef.current ?? latestRef.current;
    void pushFullState(target, pendingOptionsRef.current);
  }, [pushFullState]);

  const resetForSignOut = useCallback(() => {
    clearLocalDeltaMuStorage();
    isAuthenticatedRef.current = false;
    pendingRef.current = null;
    const fresh = createInitialState();
    latestRef.current = fresh;
    setState(fresh);
    setSyncMode("local");
  }, []);

  return { state, ready, syncMode, commitState, retrySync, resetForSignOut };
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
