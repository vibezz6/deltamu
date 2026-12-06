import { NextResponse } from "next/server";
import { createInitialState } from "@/features/deltamu/mastery";
import {
  composeDeltaMuCloudState,
  mergeDeltaMuStates,
  parseDeltaMuBackupJson,
  sanitizeStudyEvents,
  type DeltaMuCloudTables,
} from "@/features/deltamu/storage";
import type {
  DeltaMuState,
  NodeMastery,
  StudyEvent,
} from "@/features/deltamu/types";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/types";

export const dynamic = "force-dynamic";

const SNAPSHOT_STATUS = "deltamu_state_v1";
const MAX_SYNC_BODY_BYTES = 262_144;
let dmTablesAvailable: boolean | null = null;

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

function toIncomingState(body: {
  state?: Partial<DeltaMuState>;
  mastery?: NodeMastery[];
  events?: StudyEvent[];
  diagnosticCompletedAt?: number | null;
  dailyGoalXp?: number;
  mistakeHistory?: DeltaMuState["mistakeHistory"];
}): DeltaMuState {
  if (body.state) {
    const parsed = parseDeltaMuBackupJson(body.state);
    if (parsed) return parsed;
  }

  const base = createInitialState();
  const rawMastery: Record<string, NodeMastery> = {};
  for (const m of body.mastery ?? []) {
    if (m && typeof m.nodeId === "string") {
      rawMastery[m.nodeId] = m;
    }
  }

  const sanitized = parseDeltaMuBackupJson({
    version: 1,
    dailyGoalXp: body.dailyGoalXp ?? base.dailyGoalXp,
    diagnosticCompletedAt: body.diagnosticCompletedAt ?? null,
    mastery: rawMastery,
    events: sanitizeStudyEvents(body.events),
    mistakeHistory: body.mistakeHistory ?? [],
    updatedAt: Date.now(),
  });

  return sanitized ?? base;
}

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ authenticated: false, configured: false });
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ authenticated: false, configured: true });
    }

    let dm: DeltaMuCloudTables | null = null;
    if (dmTablesAvailable !== false) {
      const {
        data: masteryRows,
        error: dmErr,
        status: dmStatus,
      } = await supabase
        .from("dm_node_mastery" as never)
        .select(
          "node_id, status, mastery_score, stability_days, reps, lapses, last_reviewed_at, due_at, avg_response_ms, updated_at",
        )
        .eq("user_id", user.id);

      if (!dmErr && dmStatus >= 200 && dmStatus < 400) {
        dmTablesAvailable = true;
        const { data: eventRows } = await supabase
          .from("dm_study_events" as never)
          .select(
            "event_id, node_id, kind, is_correct, response_ms, fluency, xp_earned, created_at",
          )
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(250);

        const mastery: Record<string, NodeMastery> = {};
        for (const r of (masteryRows ?? []) as unknown as DbMasteryRow[]) {
          mastery[r.node_id] = {
            nodeId: r.node_id,
            status: r.status,
            masteryScore: r.mastery_score,
            stabilityDays: Number(r.stability_days),
            reps: r.reps,
            lapses: r.lapses,
            lastReviewedAt: r.last_reviewed_at
              ? Date.parse(r.last_reviewed_at)
              : null,
            dueAt: r.due_at ? Date.parse(r.due_at) : null,
            avgResponseMs: r.avg_response_ms,
            updatedAt: Date.parse(r.updated_at),
            everMastered: r.status === "mastered",
          };
        }

        const events: StudyEvent[] = (
          (eventRows ?? []) as unknown as DbEventRow[]
        ).map((r) => ({
          id: r.event_id,
          nodeId: r.node_id,
          kind: r.kind,
          correct: r.is_correct,
          responseMs: r.response_ms,
          fluency: r.fluency,
          xpEarned: r.xp_earned,
          createdAt: Date.parse(r.created_at),
        }));

        dm = { mastery, events };
      } else {
        dmTablesAvailable = false;
      }
    }

    const { data: snapshotRow, error: snapErr } = await supabase
      .from("placement_sessions")
      .select("id, result")
      .eq("user_id", user.id)
      .eq("status", SNAPSHOT_STATUS)
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const dmHasRows =
      dm !== null &&
      (Object.keys(dm.mastery).length > 0 || dm.events.length > 0);

    if (snapErr && !dmHasRows) {
      return NextResponse.json({
        authenticated: true,
        configured: true,
        userId: user.id,
        state: null,
        error: "Unable to load synced study state.",
      });
    }

    const parsed =
      !snapErr && snapshotRow?.result
        ? parseDeltaMuBackupJson(snapshotRow.result)
        : null;
    const state = composeDeltaMuCloudState(parsed, dm);

    return NextResponse.json({
      authenticated: true,
      configured: true,
      userId: user.id,
      storage: dmHasRows ? "deltamu_tables" : "placement_sessions",
      state,
    });
  } catch {
    return NextResponse.json({ authenticated: false, configured: true });
  }
}

function isSyncBody(value: unknown): value is {
  state?: Partial<DeltaMuState>;
  mastery?: NodeMastery[];
  events?: StudyEvent[];
  diagnosticCompletedAt?: number | null;
  dailyGoalXp?: number;
  mistakeHistory?: DeltaMuState["mistakeHistory"];
  replace?: boolean;
} {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export async function POST(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ authenticated: false, synced: false });
  }

  let rawBody = "";
  try {
    rawBody = await req.text();
  } catch {
    return NextResponse.json(
      { authenticated: false, synced: false, error: "Invalid sync payload." },
      { status: 400 },
    );
  }

  if (Buffer.byteLength(rawBody, "utf8") > MAX_SYNC_BODY_BYTES) {
    return NextResponse.json(
      { authenticated: false, synced: false, error: "Payload too large." },
      { status: 413 },
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { authenticated: false, synced: false, error: "Invalid sync payload." },
      { status: 400 },
    );
  }

  if (!isSyncBody(parsed)) {
    return NextResponse.json(
      { authenticated: false, synced: false, error: "Invalid sync payload." },
      { status: 400 },
    );
  }

  const body = parsed;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ authenticated: false, synced: false });
    }

    const incoming = toIncomingState(body);

    // 1. Try dedicated dm_node_mastery table if present
    if (dmTablesAvailable !== false) {
      const masteryRows = Object.values(incoming.mastery).map((m) => ({
        user_id: user.id,
        node_id: m.nodeId,
        status: m.status,
        mastery_score: m.masteryScore,
        stability_days: m.stabilityDays,
        reps: m.reps,
        lapses: m.lapses,
        last_reviewed_at: m.lastReviewedAt
          ? new Date(m.lastReviewedAt).toISOString()
          : null,
        due_at: m.dueAt ? new Date(m.dueAt).toISOString() : null,
        avg_response_ms: m.avgResponseMs,
      }));

      if (body.replace) {
        const { error: delMasteryErr, status: delStatus } = await supabase
          .from("dm_node_mastery" as never)
          .delete()
          .eq("user_id", user.id);

        if (!delMasteryErr && delStatus >= 200 && delStatus < 400) {
          dmTablesAvailable = true;
          await supabase
            .from("dm_study_events" as never)
            .delete()
            .eq("user_id", user.id);
        } else {
          dmTablesAvailable = false;
        }
      }

      if (dmTablesAvailable !== false && masteryRows.length > 0) {
        const { error: dmErr, status: dmStatus } = await supabase
          .from("dm_node_mastery" as never)
          .upsert(masteryRows as never, { onConflict: "user_id,node_id" });

        if (!dmErr && dmStatus >= 200 && dmStatus < 400) {
          dmTablesAvailable = true;
          const sanitizedEvents = sanitizeStudyEvents(body.events ?? incoming.events);
          const eventRows = sanitizedEvents.map((e) => ({
            user_id: user.id,
            event_id: e.id,
            node_id: e.nodeId,
            kind: e.kind,
            is_correct: e.correct,
            response_ms: e.responseMs,
            fluency: e.fluency,
            xp_earned: e.xpEarned,
            created_at: new Date(e.createdAt).toISOString(),
          }));

          if (eventRows.length > 0) {
            await supabase
              .from("dm_study_events" as never)
              .upsert(eventRows as never, {
                onConflict: "user_id,event_id",
                ignoreDuplicates: true,
              });
          }
        } else {
          dmTablesAvailable = false;
        }
      }
    }

    // 2. Canonical snapshot in RLS-protected public.placement_sessions
    //    (keeps Scoreboard + cross-device snapshot unified even if dm_* tables exist)
    const { data: existingRow } = await supabase
      .from("placement_sessions")
      .select("id, result")
      .eq("user_id", user.id)
      .eq("status", SNAPSHOT_STATUS)
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const existingState =
      !body.replace && existingRow?.result
        ? parseDeltaMuBackupJson(existingRow.result)
        : null;

    const merged = existingState
      ? mergeDeltaMuStates(existingState, incoming)
      : incoming;

    const nowIso = new Date().toISOString();
    if (existingRow?.id) {
      const { error: updErr } = await supabase
        .from("placement_sessions")
        .update({
          result: merged as unknown as Json,
          completed_at: nowIso,
        })
        .eq("id", existingRow.id)
        .eq("user_id", user.id);

      if (updErr) {
        return NextResponse.json(
          { authenticated: true, synced: false, error: "Unable to sync study state." },
          { status: 500 },
        );
      }
    } else {
      const { error: insErr } = await supabase
        .from("placement_sessions")
        .insert({
          user_id: user.id,
          status: SNAPSHOT_STATUS,
          result: merged as unknown as Json,
          completed_at: nowIso,
        });

      if (insErr) {
        return NextResponse.json(
          { authenticated: true, synced: false, error: "Unable to sync study state." },
          { status: 500 },
        );
      }
    }

    return NextResponse.json({
      authenticated: true,
      synced: true,
      storage: "placement_sessions",
      state: merged,
    });
  } catch {
    return NextResponse.json(
      { authenticated: false, synced: false, error: "Unable to sync study state." },
      { status: 500 },
    );
  }
}
