import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { NodeMastery, StudyEvent } from "@/features/deltamu/types";

export const dynamic = "force-dynamic";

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

    const [{ data: masteryRows }, { data: eventRows }] = await Promise.all([
      supabase
        .from("dm_node_mastery" as never)
        .select(
          "node_id, status, mastery_score, stability_days, reps, lapses, last_reviewed_at, due_at, avg_response_ms, updated_at",
        )
        .eq("user_id", user.id),
      supabase
        .from("dm_study_events" as never)
        .select(
          "event_id, node_id, kind, is_correct, response_ms, fluency, xp_earned, created_at",
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(250),
    ]);

    const mastery: Record<string, NodeMastery> = {};
    for (const r of ((masteryRows ?? []) as unknown as DbMasteryRow[])) {
      mastery[r.node_id] = {
        nodeId: r.node_id,
        status: r.status,
        masteryScore: r.mastery_score,
        stabilityDays: Number(r.stability_days),
        reps: r.reps,
        lapses: r.lapses,
        lastReviewedAt: r.last_reviewed_at ? Date.parse(r.last_reviewed_at) : null,
        dueAt: r.due_at ? Date.parse(r.due_at) : null,
        avgResponseMs: r.avg_response_ms,
        updatedAt: Date.parse(r.updated_at),
      };
    }

    const events: StudyEvent[] = ((eventRows ?? []) as unknown as DbEventRow[]).map(
      (r) => ({
        id: r.event_id,
        nodeId: r.node_id,
        kind: r.kind,
        correct: r.is_correct,
        responseMs: r.response_ms,
        fluency: r.fluency,
        xpEarned: r.xp_earned,
        createdAt: Date.parse(r.created_at),
      }),
    );

    const hasMastery = Object.keys(mastery).length > 0;
    return NextResponse.json({
      authenticated: true,
      configured: true,
      state: {
        version: 1,
        dailyGoalXp: 50,
        diagnosticCompletedAt: hasMastery ? Date.now() : null,
        mastery,
        events,
        updatedAt: Date.now(),
      },
    });
  } catch {
    return NextResponse.json({ authenticated: false, configured: true });
  }
}

export async function POST(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ authenticated: false, synced: false });
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ authenticated: false, synced: false });
    }

    const body = (await req.json()) as {
      mastery?: NodeMastery[];
      events?: StudyEvent[];
    };

    const masteryRows = (body.mastery ?? [])
      .filter((m) => m && typeof m.nodeId === "string")
      .map((m) => ({
        user_id: user.id,
        node_id: m.nodeId,
        status: m.status,
        mastery_score: Math.max(0, Math.min(100, Math.round(m.masteryScore))),
        stability_days: Number(m.stabilityDays.toFixed(2)),
        reps: Math.max(0, Math.round(m.reps)),
        lapses: Math.max(0, Math.round(m.lapses)),
        last_reviewed_at: m.lastReviewedAt
          ? new Date(m.lastReviewedAt).toISOString()
          : null,
        due_at: m.dueAt ? new Date(m.dueAt).toISOString() : null,
        avg_response_ms: m.avgResponseMs ? Math.round(m.avgResponseMs) : null,
      }));

    if (masteryRows.length > 0) {
      const { error } = await supabase
        .from("dm_node_mastery" as never)
        .upsert(masteryRows as never, { onConflict: "user_id,node_id" });
      if (error) {
        return NextResponse.json({
          authenticated: true,
          synced: false,
          migrationPending: true,
        });
      }
    }

    const eventRows = (body.events ?? [])
      .filter((e) => e && typeof e.id === "string" && typeof e.nodeId === "string")
      .map((e) => ({
        user_id: user.id,
        event_id: e.id,
        node_id: e.nodeId,
        kind: e.kind,
        is_correct: Boolean(e.correct),
        response_ms: Math.max(0, Math.round(e.responseMs)),
        fluency: e.fluency,
        xp_earned: Math.max(0, Math.round(e.xpEarned)),
        created_at: new Date(e.createdAt).toISOString(),
      }));

    if (eventRows.length > 0) {
      await supabase
        .from("dm_study_events" as never)
        .upsert(eventRows as never, { onConflict: "user_id,event_id", ignoreDuplicates: true });
    }

    return NextResponse.json({ authenticated: true, synced: true });
  } catch {
    return NextResponse.json(
      { authenticated: true, synced: false },
      { status: 400 },
    );
  }
}
