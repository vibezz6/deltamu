import { createInitialState } from "./mastery";
import type { DeltaMuState, NodeMastery, StudyEvent } from "./types";

export const DELTAMU_STORAGE_KEY = "deltamu_state_v1";

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function readLocalDeltaMuState(): DeltaMuState {
  if (!isBrowser()) return createInitialState();
  try {
    const raw = window.localStorage.getItem(DELTAMU_STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<DeltaMuState>;
    if (!parsed || parsed.version !== 1 || typeof parsed.mastery !== "object") {
      return createInitialState();
    }
    return {
      version: 1,
      dailyGoalXp: typeof parsed.dailyGoalXp === "number" ? parsed.dailyGoalXp : 50,
      diagnosticCompletedAt:
        typeof parsed.diagnosticCompletedAt === "number"
          ? parsed.diagnosticCompletedAt
          : null,
      mastery: (parsed.mastery ?? {}) as Record<string, NodeMastery>,
      events: Array.isArray(parsed.events) ? (parsed.events as StudyEvent[]) : [],
      updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return createInitialState();
  }
}

export function writeLocalDeltaMuState(state: DeltaMuState): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(DELTAMU_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors cleanly
  }
}

export function mergeDeltaMuStates(
  local: DeltaMuState,
  remote: Partial<DeltaMuState> | null | undefined,
): DeltaMuState {
  if (!remote || typeof remote.mastery !== "object") return local;

  const mergedMastery: Record<string, NodeMastery> = { ...local.mastery };
  for (const [nodeId, rNode] of Object.entries(remote.mastery ?? {})) {
    const lNode = mergedMastery[nodeId];
    if (!lNode) {
      mergedMastery[nodeId] = rNode;
    } else if ((rNode.updatedAt ?? 0) > (lNode.updatedAt ?? 0)) {
      mergedMastery[nodeId] = rNode;
    }
  }

  const eventMap = new Map<string, StudyEvent>();
  for (const ev of remote.events ?? []) {
    eventMap.set(ev.id, ev);
  }
  for (const ev of local.events) {
    eventMap.set(ev.id, ev);
  }
  const mergedEvents = Array.from(eventMap.values())
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 500);

  const diagTimes = [local.diagnosticCompletedAt, remote.diagnosticCompletedAt].filter(
    (t): t is number => typeof t === "number",
  );

  return {
    version: 1,
    dailyGoalXp: Math.max(local.dailyGoalXp || 50, remote.dailyGoalXp || 50),
    diagnosticCompletedAt: diagTimes.length > 0 ? Math.max(...diagTimes) : null,
    mastery: mergedMastery,
    events: mergedEvents,
    updatedAt: Math.max(local.updatedAt, remote.updatedAt ?? 0),
  };
}

export interface SyncStatusResult {
  authenticated: boolean;
  synced: boolean;
}

export async function pullDeltaMuFromCloud(): Promise<{
  authenticated: boolean;
  state: DeltaMuState;
}> {
  const local = readLocalDeltaMuState();
  if (!isBrowser()) return { authenticated: false, state: local };
  try {
    const res = await fetch("/api/deltamu/sync", { method: "GET" });
    if (!res.ok) return { authenticated: false, state: local };
    const data = (await res.json()) as {
      authenticated?: boolean;
      state?: Partial<DeltaMuState>;
    };
    if (!data.authenticated || !data.state) {
      return { authenticated: false, state: local };
    }
    const merged = mergeDeltaMuStates(local, data.state);
    writeLocalDeltaMuState(merged);
    return { authenticated: true, state: merged };
  } catch {
    return { authenticated: false, state: local };
  }
}

export async function pushDeltaMuToCloud(
  state: DeltaMuState,
  newEvents: StudyEvent[] = [],
): Promise<SyncStatusResult> {
  if (!isBrowser()) return { authenticated: false, synced: false };
  try {
    const res = await fetch("/api/deltamu/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        diagnosticCompletedAt: state.diagnosticCompletedAt,
        mastery: Object.values(state.mastery),
        events: newEvents,
      }),
    });
    if (!res.ok) return { authenticated: false, synced: false };
    const data = (await res.json()) as { authenticated?: boolean; synced?: boolean };
    return {
      authenticated: Boolean(data.authenticated),
      synced: Boolean(data.synced),
    };
  } catch {
    return { authenticated: false, synced: false };
  }
}
