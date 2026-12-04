"use client";

import {
  useOptionalDeltaMuContext,
  useProvideDeltaMuState,
  type CloudSyncState,
} from "./DeltaMuContext";

export type { CloudSyncState };

export function useDeltaMuState() {
  const ctx = useOptionalDeltaMuContext();
  const standalone = useProvideDeltaMuState(Boolean(ctx));
  return ctx ?? standalone;
}
