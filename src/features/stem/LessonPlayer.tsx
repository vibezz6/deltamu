"use client";

import { useEffect, useState } from "react";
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
 * Abandon (pause → leave) navigates without writing completion / SRS.
 * The service-role key never ships to the browser.
 */
export function LessonPlayer({ lesson, intention, plannedMinutes }: Props) {
  const router = useRouter();
  const [persistNote, setPersistNote] = useState<string | null>(null);

  // Mark the lesson started (fire-and-forget) so the dashboard's Resume CTA
  // can point back here. Best-effort: offline/anonymous it's a server no-op,
  // and a completed lesson is never downgraded by a retake.
  useEffect(() => {
    recordLessonStarted(lesson.slug).catch(() => {});
  }, [lesson.slug]);

  const leaveToLearn = () => {
    router.push("/learn");
    router.refresh();
  };

  const handleAbandon = () => {
    // No completion payload — do not pretend the session finished.
    leaveToLearn();
  };

  const handleComplete = async (_stats: SessionStats, completion?: LessonCompletion) => {
    if (completion) {
      try {
        const result = await recordLessonCompletion(lesson.slug, completion);
        // Anonymous / unconfigured are expected quiet no-ops. Any other
        // non-persist (or catch) gets one calm line so signed-in learners
        // aren't silently dropped.
        if (
          !result.persisted &&
          result.reason !== "anonymous" &&
          result.reason !== "unconfigured"
        ) {
          setPersistNote(
            "Couldn't save this session to your account. The loop still finished on this device.",
          );
          // Brief beat so the line is readable before navigate.
          await new Promise((r) => setTimeout(r, 1600));
        }
      } catch {
        setPersistNote(
          "Couldn't save this session to your account. The loop still finished on this device.",
        );
        await new Promise((r) => setTimeout(r, 1600));
      }
    }
    leaveToLearn();
  };

  return (
    <>
      {persistNote && (
        <p
          role="status"
          className="mb-3 rounded-[var(--radius-md)] border border-[var(--rule-strong)] bg-[var(--bg-sunken)] px-3 py-2 text-[13px] text-[var(--text-muted)]"
        >
          {persistNote}
        </p>
      )}
      <PureSTEMLesson
        lesson={lesson}
        onComplete={handleComplete}
        onAbandon={handleAbandon}
        intention={intention}
        plannedMinutes={plannedMinutes}
      />
    </>
  );
}
