"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ProblemDesk, type NextLessonLink } from "@/features/stem/desk/ProblemDesk";
import type { DeskCursor } from "@/features/stem/desk/cursor";
import type { LessonCompletion, SessionStats } from "@/features/stem/desk/types";
import type { PureLesson } from "@/features/stem/sampleLessons";
import {
  recordLessonCompletion,
  recordLessonCursor,
  recordLessonStarted,
} from "@/features/stem/actions";
import { markLocalCompleted, markLocalStarted } from "@/features/stem/desk/localProgress";
import { recordLocalMisses } from "@/features/stem/desk/localReview";

interface Props {
  lesson: PureLesson;
  initialCursor?: DeskCursor | null;
  nextLesson?: NextLessonLink | null;
  intention?: string;
  plannedMinutes?: number | null;
}

/**
 * LessonPlayer — the client island that hosts the deep-work player on a Next
 * route. It owns the player CSS import, and on completion it:
 *   1. persists the session (plug-in-ready owner-only writes; safe no-op when
 *      Supabase is unconfigured or the visitor is anonymous), then
 *   2. returns the learner to Continue, or the next lesson if they asked.
 *
 * Abandon (pause → leave) navigates without writing completion / SRS.
 * The service-role key never ships to the browser.
 */
export function LessonPlayer({
  lesson,
  initialCursor = null,
  nextLesson = null,
}: Props) {
  const router = useRouter();
  const [persistNote, setPersistNote] = useState<string | null>(null);
  const cursorTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Mark the lesson started (fire-and-forget) so the dashboard's Resume CTA
  // can point back here. Best-effort: offline/anonymous it's a server no-op,
  // and a completed lesson is never downgraded by a retake.
  useEffect(() => {
    markLocalStarted(lesson.slug);
    recordLessonStarted(lesson.slug).catch(() => {});
  }, [lesson.slug]);

  const handleCursor = useCallback(
    (cursor: DeskCursor | null) => {
      if (cursorTimer.current) clearTimeout(cursorTimer.current);
      cursorTimer.current = setTimeout(() => {
        recordLessonCursor(lesson.slug, cursor).catch(() => {});
      }, 600);
    },
    [lesson.slug],
  );

  useEffect(() => {
    return () => {
      if (cursorTimer.current) clearTimeout(cursorTimer.current);
    };
  }, []);

  const leaveTo = (href: string) => {
    router.push(href);
    router.refresh();
  };

  const handleAbandon = () => {
    // No completion payload — do not pretend the session finished.
    leaveTo("/dashboard");
  };

  const handleComplete = async (
    _stats: SessionStats,
    completion?: LessonCompletion,
    choice: "home" | "next" = "home",
  ) => {
    if (completion) {
      markLocalCompleted(lesson.slug);
      recordLocalMisses(lesson, completion);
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
    const href =
      choice === "next" && nextLesson ? `/learn/${nextLesson.slug}` : "/dashboard";
    leaveTo(href);
  };

  return (
    <>
      {persistNote && (
        <p
          role="status"
          className="mb-3 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--muted)]"
        >
          {persistNote}
        </p>
      )}
      <ProblemDesk
        lesson={lesson}
        initialCursor={initialCursor}
        nextLesson={nextLesson}
        onCursor={handleCursor}
        onComplete={handleComplete}
        onAbandon={handleAbandon}
      />
    </>
  );
}
