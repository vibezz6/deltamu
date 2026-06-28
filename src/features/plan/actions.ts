"use server";

import { revalidatePath } from "next/cache";
import { buildPlan } from "@/lib/plan/generate";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { Json, PlanItemState } from "@/lib/supabase/types";

/**
 * Owner-only plan persistence. Mirrors the calibration actions' contract:
 * every entry point is a quiet, throw-free no-op unless BOTH Supabase is
 * configured AND there is a signed-in user, so the offline / unconfigured
 * `/plan` flow always renders from the bundled default instead.
 */

export interface EnsurePlanOutcome {
  /** True when a live plan exists (found or freshly created) for the owner. */
  ensured: boolean;
  planId: string | null;
}

/** Pull the calibration recommendation out of a persisted placement result. */
function recommendedFromResult(result: Json | null | undefined): string | undefined {
  if (result && typeof result === "object" && !Array.isArray(result)) {
    const slug = (result as Record<string, unknown>).recommendedTopicSlug;
    if (typeof slug === "string" && slug.length > 0) return slug;
  }
  return undefined;
}

/**
 * Ensure the signed-in owner has an active plan, creating one from their latest
 * completed placement result (falling back to the default math order) when none
 * exists yet.
 *
 * Resolution order:
 *   1. unconfigured / anonymous            → no-op `{ ensured: false }`.
 *   2. `profiles.active_plan_id` set        → reuse it.
 *   3. any existing plan for the user       → adopt the newest, mark it active.
 *   4. otherwise                            → build from the latest calibration
 *      recommendation (or the default order), persist `plans` + `plan_items`
 *      (owner-only via RLS), and set it active.
 *
 * A plan can only be persisted once the math topics are seeded, since
 * `plan_items.topic_id` references real `topics` rows. With no seeded topics
 * this stays a no-op and `/plan` renders the bundled default instead.
 */
export async function ensureActivePlan(): Promise<EnsurePlanOutcome> {
  if (!isSupabaseConfigured()) return { ensured: false, planId: null };

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ensured: false, planId: null };

    // (2) An already-active plan wins.
    const { data: profile } = await supabase
      .from("profiles")
      .select("active_plan_id")
      .eq("id", user.id)
      .maybeSingle();
    if (profile?.active_plan_id) {
      return { ensured: true, planId: profile.active_plan_id };
    }

    // (3) Adopt the newest existing plan if one was created but never marked.
    const { data: existingPlan } = await supabase
      .from("plans")
      .select("id")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (existingPlan) {
      await supabase
        .from("profiles")
        .update({ active_plan_id: existingPlan.id })
        .eq("id", user.id);
      return { ensured: true, planId: existingPlan.id };
    }

    // (4) Build a fresh plan. Resolve the math subject + its seeded topics so
    // each item can reference a real topic row.
    const { data: subject } = await supabase
      .from("subjects")
      .select("id")
      .eq("slug", "math")
      .eq("is_active", true)
      .maybeSingle();

    const { data: topicRows } = subject
      ? await supabase
          .from("topics")
          .select("id, slug, title")
          .eq("subject_id", subject.id)
      : { data: null };

    // No seeded topics yet → nothing meaningful to reference; stay a no-op and
    // let the page fall back to the bundled default path.
    if (!topicRows || topicRows.length === 0) {
      return { ensured: false, planId: null };
    }

    // Latest completed calibration drives the starting line (if there is one).
    const { data: session } = await supabase
      .from("placement_sessions")
      .select("id, result")
      .eq("user_id", user.id)
      .eq("status", "completed")
      .order("completed_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const recommended = recommendedFromResult(session?.result);
    const planTopics = topicRows.map((t) => ({ slug: t.slug, title: t.title }));
    const items = buildPlan(planTopics, recommended);

    const { data: plan, error: planError } = await supabase
      .from("plans")
      .insert({
        user_id: user.id,
        subject_id: subject?.id ?? null,
        generated_from: session?.id ?? null,
      })
      .select("id")
      .single();
    if (planError || !plan) return { ensured: false, planId: null };

    const slugToTopicId = new Map(topicRows.map((t) => [t.slug, t.id]));
    const rows = items
      .map((item, index) => ({
        user_id: user.id,
        plan_id: plan.id,
        topic_id: slugToTopicId.get(item.topicSlug) ?? null,
        state: item.state,
        sort_order: index,
      }))
      .filter((row) => row.topic_id !== null);

    if (rows.length > 0) {
      const { error: itemsError } = await supabase.from("plan_items").insert(rows);
      if (itemsError) return { ensured: false, planId: null };
    }

    await supabase
      .from("profiles")
      .update({ active_plan_id: plan.id })
      .eq("id", user.id);

    return { ensured: true, planId: plan.id };
  } catch {
    // Never let a persistence hiccup break the calm render of the path.
    return { ensured: false, planId: null };
  }
}

export interface SetPlanItemStateOutcome {
  ok: boolean;
}

/**
 * Update one plan item's state for the signed-in owner — e.g. marking a topic
 * 'in_progress' on a gentle skip-ahead, or 'skipped' / 'done'. Owner-only (RLS
 * plus an explicit `user_id` filter) and a safe no-op when unconfigured,
 * anonymous, or when the owner has no active plan / matching item.
 */
export async function setPlanItemState(
  topicSlug: string,
  state: PlanItemState,
): Promise<SetPlanItemStateOutcome> {
  if (!isSupabaseConfigured()) return { ok: false };

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false };

    const { data: profile } = await supabase
      .from("profiles")
      .select("active_plan_id")
      .eq("id", user.id)
      .maybeSingle();
    const planId = profile?.active_plan_id;
    if (!planId) return { ok: false };

    const { data: topic } = await supabase
      .from("topics")
      .select("id")
      .eq("slug", topicSlug)
      .maybeSingle();
    if (!topic) return { ok: false };

    const { error } = await supabase
      .from("plan_items")
      .update({ state })
      .eq("plan_id", planId)
      .eq("topic_id", topic.id)
      .eq("user_id", user.id);
    if (error) return { ok: false };

    revalidatePath("/plan");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
