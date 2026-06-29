import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { ensureActivePlan } from "@/features/plan/actions";
import { SkillMap, type SkillMapNode } from "@/features/plan/SkillMap";
import { buildPlan } from "@/lib/plan/generate";
import { getActivePlanNodes } from "@/lib/plan/queries";
import { DEFAULT_MATH_TOPICS, lessonCountForSlug, firstLessonSlugForTopic } from "@/lib/plan/topics";
import { lessonHref } from "@/lib/plan/nextLesson";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Your plan",
};

/**
 * /plan — the personalized skill-map.
 *
 * - Configured + signed in + seeded: ensure the owner has an active plan
 *   (created from their latest calibration, owner-only RLS) and render the path
 *   from the persisted `plan_items`.
 * - Everything else (unconfigured, anonymous, or unseeded): render the bundled
 *   default path — the six math topics, first available and the rest locked —
 *   so the page is always calm and screenshot-able offline.
 *
 * Math only. The live, persisted path lights up once a project is connected and
 * the owner signs in.
 */
export default async function PlanPage() {
  const live = await loadLivePlan();
  const persisted = live !== null && live.length > 0;
  const nodes = persisted ? live : defaultPlanNodes();

  return (
    <div className="max-w-2xl">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
        Your plan
      </p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[var(--ink)]">
        Your path through math
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
        A calm route, one topic at a time. Start where it feels right — earlier
        topics stay open to revisit, and you can gently jump ahead whenever you
        like.
      </p>

      <SkillMap nodes={nodes} />

      {persisted ? <SavedNote /> : <UnsavedNote />}

      <p className="mt-8 font-mono text-[11px] uppercase tracking-wide text-[var(--muted)]">
        Math only · nothing here is locked in
      </p>
    </div>
  );
}

/**
 * Resolve the owner's live, persisted plan as SkillMap nodes, or `null` when
 * there is nothing live to show (unconfigured, anonymous, or unseeded) so the
 * caller falls back to the bundled default.
 */
async function loadLivePlan(): Promise<SkillMapNode[] | null> {
  if (!isSupabaseConfigured()) return null;

  try {
    const { ensured, planId } = await ensureActivePlan();
    if (!ensured || !planId) return null;
    const nodes = await getActivePlanNodes(planId);
    return nodes.length > 0 ? nodes : null;
  } catch {
    return null;
  }
}

/** The offline default: the six math topics, first available, the rest locked. */
function defaultPlanNodes(): SkillMapNode[] {
  return buildPlan(DEFAULT_MATH_TOPICS).map((item) => ({
    topicSlug: item.topicSlug,
    title: item.title,
    state: item.state,
    lessonCount: lessonCountForSlug(item.topicSlug),
    href: lessonHref(firstLessonSlugForTopic(item.topicSlug)),
  }));
}

function SavedNote() {
  return (
    <p className="mt-8 text-sm leading-relaxed text-[var(--muted)]">
      This path is saved to your account — your states travel with you.
    </p>
  );
}

function UnsavedNote() {
  return (
    <Card variant="quiet" density="roomy" className="mt-8 space-y-2">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
        A preview path
      </p>
      <p className="text-sm leading-relaxed text-[var(--muted)]">
        This is the default math path. Connect a Supabase project and sign in to
        save a personalized plan from your calibration — the steps live in{" "}
        <code className="font-mono text-[0.85em] text-[var(--ink)]">SETUP.md</code>.
      </p>
      <p className="text-sm leading-relaxed text-[var(--muted)]">
        Want a tailored starting line?{" "}
        <Link
          href="/calibration"
          className="text-[var(--accent)] underline-offset-4 hover:underline"
        >
          Find your starting line
        </Link>
        .
      </p>
    </Card>
  );
}
