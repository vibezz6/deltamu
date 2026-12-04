"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createInitialState } from "./mastery";
import {
  pullDeltaMuFromCloud,
  pushDeltaMuToCloud,
  readLocalDeltaMuState,
  writeLocalDeltaMuState,
} from "./storage";
import type { DeltaMuState, StudyEvent } from "./types";

export type CloudSyncState = "checking" | "local" | "cloud" | "syncing";

export function useDeltaMuState() {
  const [state, setState] = useState<DeltaMuState>(() => createInitialState());
  const [ready, setReady] = useState(false);
  const [syncMode, setSyncMode] = useState<CloudSyncState>("checking");
  const isAuthenticatedRef = useRef(false);

  useEffect(() => {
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
  }, []);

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

  return { state, ready, syncMode, commitState };
}
