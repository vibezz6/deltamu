import "server-only";

import { listTopicsWithLessons } from "@/lib/content/queries";
import { createClient } from "@/lib/supabase/server";
import type { SkillMapNode } from "@/features/plan/SkillMap";

/**
 * Read one owner's active plan as ordered {@link SkillMapNode}s.
 *
 * Runs against the server (anon + session) client, so owner-only RLS on
 * `plan_items` is what scopes the rows. The persisted item only stores a
 * `topic_id`, state, and order — the human title and lesson count are joined
 * back in from the seeded `topics` / `lessons` (via {@link listTopicsWithLessons}).
 *
 * Items whose topic can't be resolved (e.g. an unseeded reference) are skipped
 * rather than rendered as orphans. Callers guard with `isSupabaseConfigured()`
 * before invoking, since `createClient` throws when Supabase is not connected.
 */
export async function getActivePlanNodes(planId: string): Promise<SkillMapNode[]> {
  const supabase = await createClient();

  const { data: items, error } = await supabase
    .from("plan_items")
    .select("topic_id, state, sort_order")
    .eq("plan_id", planId)
    .order("sort_order", { ascending: true });

  if (error || !items || items.length === 0) return [];

  // Title + lesson count come from the seeded math content, keyed by topic id.
  const topics = await listTopicsWithLessons("math");
  const byId = new Map(topics.map((topic) => [topic.id, topic]));

  const nodes: SkillMapNode[] = [];
  for (const item of items) {
    const topic = item.topic_id ? byId.get(item.topic_id) : undefined;
    if (!topic) continue;
    nodes.push({
      topicSlug: topic.slug,
      title: topic.title,
      state: item.state,
      lessonCount: topic.lessons.length,
      href: "/learn",
    });
  }

  return nodes;
}
