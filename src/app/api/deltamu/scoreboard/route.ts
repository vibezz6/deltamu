import { NextResponse } from "next/server";
import { createInitialState } from "@/features/deltamu/mastery";
import {
  computeScoreboardMetrics,
  rankScoreboardEntries,
  toSafeDisplayName,
  type ScoreboardEntry,
} from "@/features/deltamu/scoreboard";
import { parseDeltaMuBackupJson } from "@/features/deltamu/storage";
import type { DeltaMuState } from "@/features/deltamu/types";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import {
  createServiceRoleClient,
  isServiceRoleConfigured,
} from "@/lib/supabase/service";

export const dynamic = "force-dynamic";

const SNAPSHOT_STATUS = "deltamu_state_v1";

export async function GET() {
  if (!isSupabaseConfigured() || !isServiceRoleConfigured()) {
    return NextResponse.json({
      authenticated: false,
      configured: false,
      entries: [],
    });
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({
        authenticated: false,
        configured: true,
        entries: [],
      });
    }

    const admin = createServiceRoleClient();
    const { data: snapshotRows, error: snapErr } = await admin
      .from("placement_sessions")
      .select("user_id, result, started_at")
      .eq("status", SNAPSHOT_STATUS)
      .order("started_at", { ascending: false });

    if (snapErr) {
      return NextResponse.json(
        {
          authenticated: true,
          configured: true,
          entries: [],
          error: "Unable to load standings.",
        },
        { status: 500 },
      );
    }

    const stateByUser = new Map<string, DeltaMuState>();
    for (const row of snapshotRows ?? []) {
      if (!row.user_id || stateByUser.has(row.user_id)) continue;
      const parsed = row.result ? parseDeltaMuBackupJson(row.result) : null;
      if (parsed) {
        stateByUser.set(row.user_id, parsed);
      }
    }

    if (!stateByUser.has(user.id)) {
      stateByUser.set(user.id, createInitialState());
    }

    const userIds = Array.from(stateByUser.keys());
    const displayNameMap = new Map<string, string>();

    if (userIds.length > 0) {
      const { data: profiles } = await admin
        .from("profiles")
        .select("id, display_name")
        .in("id", userIds);

      for (const p of profiles ?? []) {
        if (p.display_name?.trim()) {
          displayNameMap.set(p.id, toSafeDisplayName(p.display_name, null));
        }
      }

      const missingIds = userIds.filter((uid) => !displayNameMap.has(uid));
      await Promise.all(
        missingIds.map(async (uid) => {
          if (uid === user.id) {
            const metaName =
              typeof user.user_metadata?.username === "string"
                ? user.user_metadata.username
                : null;
            displayNameMap.set(
              uid,
              toSafeDisplayName(metaName, user.email ?? null),
            );
            return;
          }

          const { data } = await admin.auth.admin.getUserById(uid);
          const metaName =
            typeof data?.user?.user_metadata?.username === "string"
              ? data.user.user_metadata.username
              : null;
          displayNameMap.set(
            uid,
            toSafeDisplayName(metaName, data?.user?.email ?? null),
          );
        }),
      );
    }

    const now = Date.now();
    const entries: ScoreboardEntry[] = userIds.map((uid) => {
      const userState = stateByUser.get(uid) ?? createInitialState();
      const metrics = computeScoreboardMetrics(userState, now);
      return {
        userId: uid,
        displayName: displayNameMap.get(uid) ?? "Learner",
        ...metrics,
        isCurrentUser: uid === user.id,
      };
    });

    return NextResponse.json({
      authenticated: true,
      configured: true,
      entries: rankScoreboardEntries(entries, "week"),
    });
  } catch {
    return NextResponse.json(
      {
        authenticated: true,
        configured: true,
        entries: [],
        error: "Unable to load standings.",
      },
      { status: 500 },
    );
  }
}
