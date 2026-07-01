import "server-only";

import { listTopicsWithLessons } from "@/lib/content/queries";
import { createClient } from "@/lib/supabase/server";
import { topicEntryLessonSlug, lessonHref, deriveTopicState } from "@/lib/plan/nextLesson";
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

  // Title + lessons come from the seeded math content, keyed by topic id.
  const topics = await listTopicsWithLessons("math");
  const byId = new Map(topics.map((topic) => [topic.id, topic]));

  // The owner's completed lessons (RLS-scoped) → slug set, so each topic node
  // deep-links to its first *unfinished* lesson rather than the generic catalog.
  const { data: progress } = await supabase
    .from("user_progress")
    .select("lesson_id, status")
    .eq("status", "completed");
  const idToSlug = new Map<string, string>();
  for (const topic of topics) {
    for (const lesson of topic.lessons) idToSlug.set(lesson.id, lesson.slug);
  }
  const completedSlugs = new Set(
    (progress ?? [])
      .map((row) => idToSlug.get(row.lesson_id))
      .filter((slug): slug is string => Boolean(slug)),
  );

  const nodes: SkillMapNode[] = [];
  for (const item of items) {
    const topic = item.topic_id ? byId.get(item.topic_id) : undefined;
    if (!topic) continue;
    const entrySlug = topicEntryLessonSlug(topic.lessons, completedSlugs);
    const completed = topic.lessons.filter((l) => completedSlugs.has(l.slug)).length;
    nodes.push({
      topicSlug: topic.slug,
      title: topic.title,
      state: deriveTopicState(item.state, completed, topic.lessons.length),
      lessonCount: topic.lessons.length,
      completedCount: completed,
      href: lessonHref(entrySlug),
    });
  }

  return nodes;
}
