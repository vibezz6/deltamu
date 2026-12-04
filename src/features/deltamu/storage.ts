import { KNOWLEDGE_GRAPH } from "./graph";
import { createInitialState } from "./mastery";
import type { DeltaMuState, NodeMastery, StudyEvent } from "./types";

const VALID_NODE_IDS = new Set<string>(KNOWLEDGE_GRAPH.map((n) => n.id));
const VALID_EVENT_KINDS = new Set<StudyEvent["kind"]>([
  "lesson",
  "review",
  "diagnostic",
  "quiz",
]);
const VALID_FLUENCY_BANDS = new Set<StudyEvent["fluency"]>([
  "fast",
  "steady",
  "slow",
]);
const MAX_EVENTS = 500;
const MAX_XP_PER_EVENT = 60;

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export const DELTAMU_STORAGE_KEY = "deltamu_state_v1";
export const DELTAMU_OWNER_KEY = "deltamu_owner_v1";

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function readStoredOwner(): string | null {
  if (!isBrowser()) return null;
  try {
    return window.localStorage.getItem(DELTAMU_OWNER_KEY);
  } catch {
    return null;
  }
}

function writeStoredOwner(userId: string | null): void {
  if (!isBrowser()) return;
  try {
    if (userId) window.localStorage.setItem(DELTAMU_OWNER_KEY, userId);
    else window.localStorage.removeItem(DELTAMU_OWNER_KEY);
  } catch {
    // Ignore storage errors
  }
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

export function resetLocalDeltaMuState(): DeltaMuState {
  const fresh = createInitialState();
  writeLocalDeltaMuState(fresh);
  return fresh;
}

export function clearLocalDeltaMuStorage(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(DELTAMU_STORAGE_KEY);
    window.localStorage.removeItem(DELTAMU_OWNER_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function exportDeltaMuBackupJson(state: DeltaMuState): string {
  return JSON.stringify(
    {
      app: "DeltaMu",
      version: 1,
      exportedAt: new Date().toISOString(),
      state,
    },
    null,
    2,
  );
}

function isValidMasteryRecord(v: unknown): v is NodeMastery {
  if (!v || typeof v !== "object") return false;
  const r = v as Record<string, unknown>;
  return (
    typeof r.nodeId === "string" &&
    (r.status === "available" || r.status === "learning" || r.status === "mastered") &&
    typeof r.masteryScore === "number" &&
    Number.isFinite(r.masteryScore)
  );
}

function sanitizeMasteryRecord(nodeId: string, r: NodeMastery): NodeMastery {
  const status = r.status;
  const masteryScore = clamp(Math.round(r.masteryScore), 0, 100);
  const rawStability =
    typeof r.stabilityDays === "number" && Number.isFinite(r.stabilityDays)
      ? r.stabilityDays
      : 1;
  const stabilityDays = Number(clamp(rawStability, 0.5, 365).toFixed(2));
  const reps =
    typeof r.reps === "number" && Number.isFinite(r.reps)
      ? clamp(Math.round(r.reps), 0, 10_000)
      : 0;
  const lapses =
    typeof r.lapses === "number" && Number.isFinite(r.lapses)
      ? clamp(Math.round(r.lapses), 0, 10_000)
      : 0;
  const lastReviewedAt =
    typeof r.lastReviewedAt === "number" && Number.isFinite(r.lastReviewedAt)
      ? Math.round(r.lastReviewedAt)
      : null;
  const dueAt =
    typeof r.dueAt === "number" && Number.isFinite(r.dueAt)
      ? Math.round(r.dueAt)
      : null;
  const avgResponseMs =
    typeof r.avgResponseMs === "number" && Number.isFinite(r.avgResponseMs)
      ? clamp(Math.round(r.avgResponseMs), 0, 3_600_000)
      : null;
  const updatedAt =
    typeof r.updatedAt === "number" && Number.isFinite(r.updatedAt)
      ? Math.round(r.updatedAt)
      : Date.now();

  return {
    nodeId,
    status,
    masteryScore,
    stabilityDays,
    reps,
    lapses,
    lastReviewedAt,
    dueAt,
    avgResponseMs,
    updatedAt,
    everMastered: Boolean(r.everMastered || status === "mastered"),
  };
}

export function sanitizeStudyEvents(raw: unknown): StudyEvent[] {
  if (!Array.isArray(raw)) return [];
  const out: StudyEvent[] = [];
  for (const item of raw) {
    if (out.length >= MAX_EVENTS) break;
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const ev = item as Record<string, unknown>;
    if (typeof ev.id !== "string" || !ev.id.trim() || ev.id.length > 120) continue;
    if (typeof ev.nodeId !== "string" || !VALID_NODE_IDS.has(ev.nodeId)) continue;
    if (!VALID_EVENT_KINDS.has(ev.kind as StudyEvent["kind"])) continue;
    if (!VALID_FLUENCY_BANDS.has(ev.fluency as StudyEvent["fluency"])) continue;
    if (typeof ev.correct !== "boolean") continue;
    if (typeof ev.responseMs !== "number" || !Number.isFinite(ev.responseMs)) continue;
    if (
      typeof ev.createdAt !== "number" ||
      !Number.isFinite(ev.createdAt) ||
      ev.createdAt <= 0
    ) {
      continue;
    }
    if (typeof ev.xpEarned !== "number" || !Number.isFinite(ev.xpEarned)) continue;

    out.push({
      id: ev.id.trim(),
      nodeId: ev.nodeId,
      kind: ev.kind as StudyEvent["kind"],
      correct: ev.correct,
      responseMs: clamp(Math.round(ev.responseMs), 0, 3_600_000),
      fluency: ev.fluency as StudyEvent["fluency"],
      xpEarned: clamp(Math.round(ev.xpEarned), 0, MAX_XP_PER_EVENT),
      createdAt: Math.round(ev.createdAt),
    });
  }
  return out;
}

export function parseDeltaMuBackupJson(raw: unknown): DeltaMuState | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;

  let candidate: Record<string, unknown> = obj;
  if (obj.app === "DeltaMu" && obj.state && typeof obj.state === "object") {
    candidate = obj.state as Record<string, unknown>;
  }

  if (candidate.version !== 1) return null;
  if (!candidate.mastery || typeof candidate.mastery !== "object" || Array.isArray(candidate.mastery)) {
    return null;
  }

  const rawMastery = candidate.mastery as Record<string, unknown>;
  const mastery: Record<string, NodeMastery> = {};
  for (const [k, v] of Object.entries(rawMastery)) {
    if (!isValidMasteryRecord(v)) return null;
    if (!VALID_NODE_IDS.has(k) || !VALID_NODE_IDS.has(v.nodeId)) continue;
    mastery[k] = sanitizeMasteryRecord(k, v);
  }

  const events = sanitizeStudyEvents(candidate.events);

  return {
    version: 1,
    dailyGoalXp:
      typeof candidate.dailyGoalXp === "number" &&
      Number.isFinite(candidate.dailyGoalXp) &&
      candidate.dailyGoalXp > 0
        ? clamp(Math.round(candidate.dailyGoalXp), 10, 500)
        : 50,
    diagnosticCompletedAt:
      typeof candidate.diagnosticCompletedAt === "number" &&
      Number.isFinite(candidate.diagnosticCompletedAt) &&
      candidate.diagnosticCompletedAt > 0
        ? Math.round(candidate.diagnosticCompletedAt)
        : null,
    mastery,
    events,
    updatedAt:
      typeof candidate.updatedAt === "number" &&
      Number.isFinite(candidate.updatedAt) &&
      candidate.updatedAt > 0
        ? Math.round(candidate.updatedAt)
        : Date.now(),
  };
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

function hasAnyProgress(s: DeltaMuState): boolean {
  return (
    Object.keys(s.mastery).length > 0 ||
    s.events.length > 0 ||
    s.diagnosticCompletedAt !== null
  );
}

function needsCloudUpload(
  merged: DeltaMuState,
  remote: Partial<DeltaMuState> | null | undefined,
): boolean {
  if (!hasAnyProgress(merged)) return false;
  if (!remote) return true;
  if (Object.keys(merged.mastery).length > Object.keys(remote.mastery ?? {}).length) {
    return true;
  }
  if (merged.events.length > (remote.events?.length ?? 0)) return true;
  if ((merged.diagnosticCompletedAt ?? 0) > (remote.diagnosticCompletedAt ?? 0)) {
    return true;
  }
  return merged.updatedAt > (remote.updatedAt ?? 0);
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
    const res = await fetch("/api/deltamu/sync", {
      method: "GET",
      cache: "no-store",
    });
    if (!res.ok) return { authenticated: false, state: local };
    const data = (await res.json()) as {
      authenticated?: boolean;
      userId?: string;
      state?: Partial<DeltaMuState> | null;
    };
    if (!data.authenticated || !data.userId) {
      return { authenticated: false, state: local };
    }

    const storedOwner = readStoredOwner();
    const remoteState = data.state ?? null;

    // Different account signed in on this browser -> isolate to remote state
    if (storedOwner && storedOwner !== data.userId) {
      const cleanRemote = remoteState
        ? mergeDeltaMuStates(createInitialState(), remoteState)
        : createInitialState();
      writeStoredOwner(data.userId);
      writeLocalDeltaMuState(cleanRemote);
      return { authenticated: true, state: cleanRemote };
    }

    // Guest-to-account upgrade or same user -> merge and auto-push pre-login progress
    const merged = remoteState
      ? mergeDeltaMuStates(local, remoteState)
      : local;
    writeStoredOwner(data.userId);
    writeLocalDeltaMuState(merged);

    if (needsCloudUpload(merged, remoteState)) {
      await pushDeltaMuToCloud(merged, merged.events);
    }

    return { authenticated: true, state: merged };
  } catch {
    return { authenticated: false, state: local };
  }
}

export async function pushDeltaMuToCloud(
  state: DeltaMuState,
  newEvents: StudyEvent[] = [],
  options: { replace?: boolean } = {},
): Promise<SyncStatusResult> {
  if (!isBrowser()) return { authenticated: false, synced: false };
  try {
    const res = await fetch("/api/deltamu/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        state,
        diagnosticCompletedAt: state.diagnosticCompletedAt,
        dailyGoalXp: state.dailyGoalXp,
        mastery: Object.values(state.mastery),
        events: newEvents,
        replace: Boolean(options.replace),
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
