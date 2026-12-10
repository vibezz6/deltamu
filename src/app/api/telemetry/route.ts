import { NextResponse } from "next/server";
import { generateMentorBriefing } from "@/features/deltamu/mentorEngine";
import { createInitialState } from "@/features/deltamu/mastery";
import { computeOperativeProfile } from "@/features/deltamu/operative";
import type { DeltaMuState, NodeMastery, StudyEvent } from "@/features/deltamu/types";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const LOCAL = { ok: true, authenticated: false, source: "local" } as const;

interface DbMasteryRow {
  node_id: string;
  status: "available" | "learning" | "mastered";
  mastery_score: number;
  stability_days: number;
  reps: number;
  lapses: number;
  last_reviewed_at: string | null;
  due_at: string | null;
  avg_response_ms: number | null;
  updated_at: string;
}

interface DbEventRow {
  event_id: string;
  node_id: string;
  kind: StudyEvent["kind"];
  is_correct: boolean;
  response_ms: number;
  fluency: StudyEvent["fluency"];
  xp_earned: number;
  created_at: string;
}

function localResponse() {
  return NextResponse.json(LOCAL);
}

function isMasteryStatus(value: string): value is NodeMastery["status"] {
  return value === "available" || value === "learning" || value === "mastered";
}

function isEventKind(value: string): value is StudyEvent["kind"] {
  return value === "lesson" || value === "review" || value === "diagnostic" || value === "quiz";
}

function isFluency(value: string): value is StudyEvent["fluency"] {
  return value === "fast" || value === "steady" || value === "slow";
}

function masteryFromRow(row: DbMasteryRow): NodeMastery | null {
  if (!row || typeof row.node_id !== "string" || !isMasteryStatus(row.status)) return null;
  const updatedAt = Date.parse(row.updated_at);
  return {
    nodeId: row.node_id,
    status: row.status,
    masteryScore: Number(row.mastery_score) || 0,
    stabilityDays: Number(row.stability_days) || 1,
    reps: Number(row.reps) || 0,
    lapses: Number(row.lapses) || 0,
    lastReviewedAt: row.last_reviewed_at ? Date.parse(row.last_reviewed_at) : null,
    dueAt: row.due_at ? Date.parse(row.due_at) : null,
    avgResponseMs: row.avg_response_ms,
    updatedAt: Number.isFinite(updatedAt) ? updatedAt : Date.now(),
    everMastered: row.status === "mastered",
  };
}

function eventFromRow(row: DbEventRow): StudyEvent | null {
  if (!row || typeof row.event_id !== "string" || typeof row.node_id !== "string") return null;
  if (!isEventKind(row.kind) || !isFluency(row.fluency)) return null;
  const createdAt = Date.parse(row.created_at);
  if (!Number.isFinite(createdAt)) return null;
  return {
    id: row.event_id,
    nodeId: row.node_id,
    kind: row.kind,
    correct: Boolean(row.is_correct),
    responseMs: Number(row.response_ms) || 0,
    fluency: row.fluency,
    xpEarned: Number(row.xp_earned) || 0,
    createdAt,
  };
}

function stateFromTables(masteryRows: DbMasteryRow[], eventRows: DbEventRow[]): DeltaMuState {
  const base = createInitialState();
  const mastery: Record<string, NodeMastery> = {};
  let updatedAt = base.updatedAt;
  for (const row of masteryRows) {
    const record = masteryFromRow(row);
    if (!record) continue;
    mastery[record.nodeId] = record;
    if (record.updatedAt > updatedAt) updatedAt = record.updatedAt;
  }
  const events = eventRows
    .map(eventFromRow)
    .filter((event): event is StudyEvent => event !== null)
    .sort((a, b) => a.createdAt - b.createdAt);
  for (const event of events) {
    if (event.createdAt > updatedAt) updatedAt = event.createdAt;
  }
  return {
    ...base,
    mastery,
    events,
    updatedAt,
  };
}

export async function GET() {
  if (!isSupabaseConfigured()) return localResponse();

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return localResponse();

    const masteryQuery = await supabase
      .from("dm_node_mastery" as never)
      .select(
        "node_id, status, mastery_score, stability_days, reps, lapses, last_reviewed_at, due_at, avg_response_ms, updated_at",
      )
      .eq("user_id", user.id);

    const masteryResult = masteryQuery as {
      data: DbMasteryRow[] | null;
      error: { message?: string } | null;
    };
    if (masteryResult.error) return localResponse();

    const eventsQuery = await supabase
      .from("dm_study_events" as never)
      .select(
        "event_id, node_id, kind, is_correct, response_ms, fluency, xp_earned, created_at",
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1000);

    const eventsResult = eventsQuery as {
      data: DbEventRow[] | null;
      error: { message?: string } | null;
    };
    if (eventsResult.error) return localResponse();

    const now = Date.now();
    const state = stateFromTables(masteryResult.data ?? [], eventsResult.data ?? []);
    return NextResponse.json({
      ok: true,
      authenticated: true,
      source: "supabase",
      profile: computeOperativeProfile(state, now),
      briefing: generateMentorBriefing(state, now),
      syncedAt: new Date(now).toISOString(),
    });
  } catch {
    return localResponse();
  }
}
