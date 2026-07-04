"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import "@/features/stem/player.css";
import { PureSTEMLesson } from "@/features/stem/PureSTEMLesson";
import type { PureLesson } from "@/features/stem/sampleLessons";
import type { SessionStats, LessonCompletion } from "@/features/stem/useLessonMachine";
import { recordLessonCompletion, recordLessonStarted } from "@/features/stem/actions";

interface Props {
  lesson: PureLesson;
  intention?: string;
  plannedMinutes?: number | null;
}

/**
 * LessonPlayer — the client island that hosts the deep-work player on a Next
 * route. It owns the player CSS import, and on completion it:
 *   1. persists the session (plug-in-ready owner-only writes; safe no-op when
 *      Supabase is unconfigured or the visitor is anonymous), then
 *   2. returns the learner to the lesson list.
 *
 * The persistence call goes to a server action, so no service-role key or
 * privileged logic ever ships to the browser.
 */
export function LessonPlayer({ lesson, intention, plannedMinutes }: Props) {
  const router = useRouter();

  // Mark the lesson started (fire-and-forget) so the dashboard's Resume CTA
  // can point back here. Best-effort: offline/anonymous it's a server no-op,
  // and a completed lesson is never downgraded by a retake.
  useEffect(() => {
    recordLessonStarted(lesson.slug).catch(() => {});
  }, [lesson.slug]);

  const handleComplete = async (_stats: SessionStats, completion?: LessonCompletion) => {
    if (completion) {
      // Await so the owner-only write lands before we navigate away. The action
      // never throws (it resolves to a result), but guard regardless.
      try {
        await recordLessonCompletion(lesson.slug, completion);
      } catch {
        // Persistence is best-effort; the loop completes locally regardless.
      }
    }
    router.push("/learn");
    router.refresh();
  };

  return (
    <PureSTEMLesson
      lesson={lesson}
      onComplete={handleComplete}
      intention={intention}
      plannedMinutes={plannedMinutes}
    />
  );
}
