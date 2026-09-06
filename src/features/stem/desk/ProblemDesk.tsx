"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { TeachVisual } from "@/features/stem/TeachVisual";
import { itemStem, type DeskItem } from "@/features/stem/desk/compileQueue";
import { BilingualText } from "@/features/stem/desk/BilingualText";
import { shortEnglishTitle } from "@/features/stem/desk/bilingual";
import { MathText } from "@/features/stem/desk/StemMath";
import { PinSittingButton } from "@/features/stem/desk/PinSittingButton";
import { ReflectJot } from "@/features/stem/desk/ReflectJot";
import { useDeskSession } from "@/features/stem/desk/useDeskSession";
import type { DeskCursor } from "@/features/stem/desk/cursor";
import type { LessonCompletion, SessionStats } from "@/features/stem/desk/types";
import type { PureLesson } from "@/features/stem/sampleLessons";
import "@/features/stem/desk/desk.css";

export interface NextLessonLink {
  slug: string;
  title: string;
}

interface Props {
  lesson: PureLesson;
  initialCursor?: DeskCursor | null;
  nextLesson?: NextLessonLink | null;
  onCursor?: (cursor: DeskCursor | null) => void;
  onComplete?: (
    stats: SessionStats,
    completion: LessonCompletion,
    choice?: "home" | "next",
  ) => void;
  onAbandon?: () => void;
}

function kicker(item: DeskItem): string {
  switch (item.kind) {
    case "teach":
      return "The idea";
    case "worked":
      return "Worked example";
    case "attempt":
      return item.source === "rep" ? "Repair" : "Your turn";
    case "check":
      return "Check";
  }
}

export function ProblemDesk({
  lesson,
  initialCursor,
  nextLesson = null,
  onCursor,
  onComplete,
  onAbandon,
}: Props) {
  const finishChoice = useRef<"home" | "next">("home");
  const session = useDeskSession({
    lesson,
    initialCursor,
    onCursor,
    onComplete: (stats, completion) => onComplete?.(stats, completion, finishChoice.current),
    onAbandon,
  });
  const { item, index, total, closed } = session;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (closed) return;
        event.preventDefault();
        session.setShowPause(true);
        return;
      }
      if (
        item?.kind === "check" &&
        !session.revealed &&
        (event.key === "ArrowDown" || event.key === "ArrowRight" || event.key === "ArrowUp" || event.key === "ArrowLeft")
      ) {
        event.preventDefault();
        const n = item.quiz.options.length;
        if (n === 0) return;
        const cur = session.selected ?? (event.key === "ArrowUp" || event.key === "ArrowLeft" ? 0 : -1);
        const delta = event.key === "ArrowUp" || event.key === "ArrowLeft" ? -1 : 1;
        session.selectOption((cur + delta + n) % n);
        return;
      }
      if (event.key !== "Enter" && event.key !== " ") return;
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "TEXTAREA" || tag === "INPUT") return;
      if (closed) {
        // Let focused close-screen controls (understanding, Next, Done) fire.
        if (tag === "BUTTON" || tag === "A") return;
        event.preventDefault();
        if (session.canFinish) {
          finishChoice.current = nextLesson ? "next" : "home";
          session.finish();
        }
        return;
      }
      event.preventDefault();
      if (item?.kind === "check" && !session.revealed && session.selected !== undefined) {
        session.checkMc();
        return;
      }
      if (session.canAdvance) session.next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div
      className="desk"
      data-simple-deep-work="true"
      data-desk={lesson.focus === "english" ? "english" : "math"}
    >
      {session.showPause ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pause session"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          onClick={() => session.setShowPause(false)}
        >
          <div
            className="w-full max-w-sm rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="text-lg font-semibold">Pause?</div>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
              This item is saved on this device. Leave now and you can pick up
              here later. Finishing writes misses to review.
            </p>
            <div className="mt-5 flex gap-2">
              <Button className="flex-1" onClick={session.keepGoing}>
                Keep going
              </Button>
              <Button variant="ghost" className="flex-1" onClick={session.leave}>
                Leave
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <div className="desk-shell">
        <header className="desk-top">
          <h1 className="desk-title">
            {lesson.focus === "english" ? shortEnglishTitle(lesson.title) : lesson.title}
          </h1>
          <div className="flex items-center gap-3">
            <span className="desk-count" data-testid="desk-progress">
              {closed ? `${total} / ${total}` : `${index + 1} / ${total}`}
            </span>
            <button
              type="button"
              onClick={() => session.setShowPause(true)}
              className="inline-flex min-h-11 min-w-11 items-center justify-center px-2 text-xs text-[var(--muted)] underline-offset-4 hover:text-[var(--ink)] hover:underline"
            >
              Pause
            </button>
          </div>
        </header>
        <div
          className="desk-bar"
          role="meter"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={closed ? total : index + 1}
          aria-label="Lesson progress"
        >
          <span style={{ width: `${total === 0 ? 0 : ((closed ? total : index) / total) * 100}%` }} />
        </div>

        {closed ? (
          <CloseScreen
            session={session}
            nextLesson={nextLesson}
            english={lesson.focus === "english"}
            lessonSlug={lesson.slug}
            lessonTitle={lesson.focus === "english" ? shortEnglishTitle(lesson.title) : lesson.title}
            reflect={lesson.reflectPrompt}
            pitfalls={lesson.pitfalls}
            onFinish={(choice) => {
              finishChoice.current = choice;
              session.finish();
            }}
          />
        ) : item ? (
          <section className="desk-body" key={item.id} aria-current="step" aria-label={`${kicker(item)}, step ${index + 1} of ${total}`}>
            <div className="desk-kicker">
              <span>{kicker(item)}</span>
              <span aria-hidden className="opacity-60"> · Step {index + 1}</span>
            </div>
            <ItemBody item={item} session={session} english={lesson.focus === "english"} />
          </section>
        ) : null}
      </div>
    </div>
  );
}

function ItemBody({
  item,
  session,
  english,
}: {
  item: DeskItem;
  session: ReturnType<typeof useDeskSession>;
  english: boolean;
}) {
  const Stem = english ? BilingualText : MathLine;

  if (item.kind === "teach") {
    return (
      <>
        {english ? (
          <BilingualText text={item.beat.body} className="desk-prose" testId="desk-stem" />
        ) : (
          <p className="desk-prose" data-testid="desk-stem">
            <MathText text={item.beat.body} />
          </p>
        )}
        {item.beat.example ? (
          english ? (
            <div className="desk-example">
              <BilingualText text={item.beat.example.problem} />
              <BilingualText text={item.beat.example.result} className="desk-example-out" />
            </div>
          ) : (
            <p className="desk-example">
              <MathText text={item.beat.example.problem} /> → <MathText text={item.beat.example.result} />
            </p>
          )
        ) : null}
        {item.beat.visual ? (
          <div className="desk-visual">
            <TeachVisual visual={item.beat.visual} />
          </div>
        ) : null}
        {item.beat.takeaway ? (
          english ? (
            <BilingualText text={item.beat.takeaway} className="desk-takeaway" />
          ) : (
            <p className="desk-formula">
              <MathText text={item.beat.takeaway} />
            </p>
          )
        ) : null}
        <div className="desk-actions">
          <Button data-step-action onClick={session.next}>
            Next →
          </Button>
        </div>
      </>
    );
  }

  if (item.kind === "worked") {
    return (
      <>
        <Stem text={item.example.problem} className="desk-stem" testId="desk-stem" />
        <p className="desk-hint">Study the method. Copy the same move on paper.</p>
        <Why solution={session.solution} explanation={session.explanation} bilingual={english} />
        <div className="desk-actions">
          <Button data-step-action onClick={session.next}>
            Next →
          </Button>
        </div>
      </>
    );
  }

  if (item.kind === "attempt") {
    return (
      <>
        <Stem text={itemStem(item)} className="desk-stem" testId="desk-stem" />
        <p className="desk-hint desk-paper-cue" data-testid="paper-cue">
          Paper first — work this on paper. No answers here; the sealed check comes after.
        </p>
        <div className="desk-print-hide mt-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink)]"
          >
            Print try sheet
          </button>
        </div>
        {session.revealed ? (
          <>
            <p className="mt-4 font-mono text-sm text-[var(--muted)]" data-self-report-locked>
              You marked: {session.verdict === "ok" ? "Got it" : "Missed it"}
            </p>
            <Why solution={session.solution} explanation={session.explanation} bilingual={english} />
          </>
        ) : null}
        <div className="desk-actions">
          {session.revealed ? (
            <Button data-step-action onClick={session.next}>
              Next →
            </Button>
          ) : (
            <>
              <Button data-step-action onClick={() => session.markAttempt("ok")}>
                Got it
              </Button>
              <Button data-step-action variant="ghost" onClick={() => session.markAttempt("miss")}>
                I missed it
              </Button>
            </>
          )}
        </div>
      </>
    );
  }

  const options = item.quiz.options;
  return (
    <>
      <Stem text={item.quiz.q} className="desk-stem" testId="desk-stem" />
      {!session.revealed ? (
        <p className="desk-hint">
          Sealed until you work it on paper. Pick one — you can change it before you check.
        </p>
      ) : null}
      <div className="desk-options" role="radiogroup" aria-label="Sealed answer choices">
        {options.map((opt, oi) => {
          const selected = session.selected === oi;
          const correct = session.revealed && oi === item.quiz.correct;
          const wrong = session.revealed && selected && oi !== item.quiz.correct;
          return (
            <button
              key={opt}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={session.revealed}
              data-selected={selected}
              data-correct={correct || undefined}
              data-wrong={wrong || undefined}
              className="desk-option"
              onClick={() => session.selectOption(oi)}
            >
              {english ? <BilingualText text={opt} /> : <MathText text={opt} />}
            </button>
          );
        })}
      </div>
      {session.revealed ? (
        <Why solution={session.solution} explanation={session.explanation} bilingual={english} />
      ) : null}
      <div className="desk-actions">
        {session.revealed ? (
          session.selected !== item.quiz.correct ? (
            <>
              <Button
                data-step-action
                data-understanding-action
                variant="ghost"
                onClick={() => {
                  session.markUnderstanding(item.id, false);
                  session.next();
                }}
              >
                Still shaky
              </Button>
              <Button
                data-step-action
                data-understanding-action
                onClick={() => {
                  session.markUnderstanding(item.id, true);
                  session.next();
                }}
              >
                I see it
              </Button>
            </>
          ) : (
            <Button data-step-action onClick={session.next}>
              Next →
            </Button>
          )
        ) : (
          <Button
            data-step-action
            disabled={session.selected === undefined}
            onClick={session.checkMc}
            title={session.selected === undefined ? "Pick an answer first" : "Check sealed answer"}
          >
            Check
          </Button>
        )}
      </div>
    </>
  );
}

function MathLine({
  text,
  className,
  testId,
}: {
  text: string;
  className?: string;
  testId?: string;
}) {
  return (
    <p className={className} data-testid={testId}>
      <MathText text={text} />
    </p>
  );
}

function Why({
  solution,
  explanation,
  bilingual = false,
}: {
  solution?: string;
  explanation?: string;
  bilingual?: boolean;
}) {
  if (!solution && !explanation) return null;
  return (
    <div className="desk-why">
      <div className="desk-why-label">Why</div>
      {solution ? (
        bilingual ? (
          <BilingualText text={solution} className="desk-solution" />
        ) : (
          <p className="desk-solution">
            <MathText text={solution} />
          </p>
        )
      ) : null}
      {explanation ? (
        bilingual ? (
          <BilingualText text={explanation} className="desk-explain" />
        ) : (
          <p className="desk-explain">
            <MathText text={explanation} />
          </p>
        )
      ) : null}
    </div>
  );
}

function CloseScreen({
  session,
  nextLesson,
  english,
  lessonSlug,
  lessonTitle,
  reflect,
  pitfalls,
  onFinish,
}: {
  session: ReturnType<typeof useDeskSession>;
  nextLesson: NextLessonLink | null;
  english: boolean;
  lessonSlug: string;
  lessonTitle: string;
  reflect: string;
  pitfalls: string[];
  onFinish: (choice: "home" | "next") => void;
}) {
  const nextTitle = nextLesson
    ? english
      ? shortEnglishTitle(nextLesson.title)
      : nextLesson.title
    : "";
  return (
    <section className="desk-body desk-close">
      <p className="desk-kicker">Done</p>
      <h2 className="text-[1.5rem] font-semibold tracking-tight">That&rsquo;s the sitting.</h2>
      <p className="mt-3 text-[0.95rem] leading-relaxed text-[var(--muted)]">
        {session.missedChecks.length > 0
          ? "You worked it on paper. That miss is waiting in Review."
          : "You worked it on paper."}
      </p>
      {reflect ? (
        <div className="mt-4 border-l-2 border-[var(--accent)] pl-3">
          <p className="text-[0.95rem] leading-relaxed text-[var(--ink)]">
            {reflect}
          </p>
          <ReflectJot slug={lessonSlug} />
        </div>
      ) : null}
      {pitfalls.length > 0 ? (
        <div className="mt-4">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
            Watch for next time
          </h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-[0.9rem] leading-relaxed text-[var(--muted)]">
            {pitfalls.map((pitfall) => (
              <li key={pitfall}>{pitfall}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="desk-actions">
        <Button data-step-action onClick={() => onFinish("home")}>
          Done
        </Button>
        {nextLesson ? (
          <Button
            data-step-action
            data-testid="next-lesson"
            variant="secondary"
            size="lg"
            onClick={() => onFinish("next")}
          >
            Next · {nextTitle}
          </Button>
        ) : null}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <PinSittingButton slug={lessonSlug} title={lessonTitle} />
        <a
          href="/notebook"
          className="inline-flex min-h-11 items-center rounded-[var(--radius)] px-2 text-sm text-[var(--muted)] underline underline-offset-4 hover:text-[var(--ink)]"
        >
          Open Notebook
        </a>
        <a
          href="/today"
          className="inline-flex min-h-11 items-center rounded-[var(--radius)] px-2 text-sm text-[var(--muted)] underline underline-offset-4 hover:text-[var(--ink)]"
        >
          Back to Today
        </a>
      </div>
    </section>
  );
}
