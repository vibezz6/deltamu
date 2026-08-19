"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { TeachVisual } from "@/features/stem/TeachVisual";
import { itemStem, type DeskItem } from "@/features/stem/desk/compileQueue";
import { MathText } from "@/features/stem/desk/StemMath";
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
      if (item?.kind === "worked" && !session.revealed) {
        session.revealWorked();
        return;
      }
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
    <div className="desk" data-simple-deep-work="true">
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
              here later. Finishing the lesson is what writes review items to
              your account.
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
          <h1 className="desk-title">{lesson.title}</h1>
          <div className="flex items-center gap-3">
            <span className="desk-count" data-testid="desk-progress">
              {closed ? `${total} / ${total}` : `${index + 1} / ${total}`}
            </span>
            <button
              type="button"
              onClick={() => session.setShowPause(true)}
              className="text-[11px] text-[var(--muted)] underline-offset-4 hover:text-[var(--ink)] hover:underline"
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
            lesson={lesson}
            session={session}
            nextLesson={nextLesson}
            onFinish={(choice) => {
              finishChoice.current = choice;
              session.finish();
            }}
          />
        ) : item ? (
          <section className="desk-body" key={item.id}>
            <div className="desk-kicker">{kicker(item)}</div>
            <ItemBody item={item} session={session} />
          </section>
        ) : null}
      </div>
    </div>
  );
}

function ItemBody({
  item,
  session,
}: {
  item: DeskItem;
  session: ReturnType<typeof useDeskSession>;
}) {
  if (item.kind === "teach") {
    return (
      <>
        <p className="desk-prose" data-testid="desk-stem">
          <MathText text={item.beat.body} />
        </p>
        {item.beat.example ? (
          <p className="desk-example">
            <MathText text={item.beat.example.problem} /> → <MathText text={item.beat.example.result} />
          </p>
        ) : null}
        {item.beat.visual ? <TeachVisual visual={item.beat.visual} /> : null}
        {item.beat.takeaway ? (
          <p className="desk-hint">
            <MathText text={item.beat.takeaway} />
          </p>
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
        <p className="desk-stem" data-testid="desk-stem">
          <MathText text={item.example.problem} />
        </p>
        <p className="desk-hint">Work this on paper, then check.</p>
        {session.revealed ? (
          <Why solution={session.solution} explanation={session.explanation} />
        ) : null}
        <div className="desk-actions">
          {session.revealed ? (
            <Button data-step-action onClick={session.next}>
              Next →
            </Button>
          ) : (
            <Button data-step-action variant="secondary" onClick={session.revealWorked}>
              Show solution
            </Button>
          )}
        </div>
      </>
    );
  }

  if (item.kind === "attempt") {
    return (
      <>
        <p className="desk-stem" data-testid="desk-stem">
          <MathText text={itemStem(item)} />
        </p>
        <p className="desk-hint">Work this on paper, then check.</p>
        {session.revealed ? (
          <>
            <p className="mt-4 font-mono text-sm text-[var(--muted)]" data-self-report-locked>
              You marked: {session.verdict === "ok" ? "Got it" : "Missed it"}
            </p>
            <Why solution={session.solution} explanation={session.explanation} />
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
      <p className="desk-stem" data-testid="desk-stem">
        <MathText text={item.quiz.q} />
      </p>
      <div className="desk-options" role="radiogroup" aria-label="Answer choices">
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
              <MathText text={opt} />
            </button>
          );
        })}
      </div>
      {session.revealed ? (
        <Why solution={session.solution} explanation={session.explanation} />
      ) : null}
      <div className="desk-actions">
        {session.revealed ? (
          <Button data-step-action onClick={session.next}>
            Next →
          </Button>
        ) : (
          <Button
            data-step-action
            disabled={session.selected === undefined}
            onClick={session.checkMc}
          >
            Check
          </Button>
        )}
      </div>
    </>
  );
}

function Why({ solution, explanation }: { solution?: string; explanation?: string }) {
  if (!solution && !explanation) return null;
  return (
    <div className="desk-why">
      <div className="desk-why-label">Why</div>
      {solution ? (
        <p className="desk-solution">
          <MathText text={solution} />
        </p>
      ) : null}
      {explanation ? (
        <p className="desk-explain">
          <MathText text={explanation} />
        </p>
      ) : null}
    </div>
  );
}

function CloseScreen({
  lesson,
  session,
  nextLesson,
  onFinish,
}: {
  lesson: PureLesson;
  session: ReturnType<typeof useDeskSession>;
  nextLesson: NextLessonLink | null;
  onFinish: (choice: "home" | "next") => void;
}) {
  const stats = session.buildStats();
  return (
    <section className="desk-body desk-close">
      <p className="desk-kicker">Done</p>
      <h2 className="text-[1.5rem] font-semibold tracking-tight">Session saved.</h2>
      <p className="mt-3 text-[0.95rem] leading-relaxed text-[var(--muted)]">
        {stats.quizTotal > 0
          ? `${stats.quizScore} of ${stats.quizTotal} checks correct.`
          : "You worked the idea through."}{" "}
        {stats.accuracy > 0 ? `Overall ${stats.accuracy}% on the items you marked.` : null}
      </p>

      {session.missedChecks.length > 0 ? (
        <div className="mt-8">
          <div className="desk-kicker">Before you go</div>
          {session.missedChecks.map((row) => {
            if (row.kind !== "check") return null;
            const verdict = session.understanding[row.id];
            return (
              <div key={row.id} className="desk-miss">
                <span className="min-w-0 truncate text-sm">{row.quiz.q}</span>
                {verdict ? (
                  <span
                    className="shrink-0 font-mono text-xs text-[var(--muted)]"
                    data-understanding-locked
                  >
                    {verdict === "understood" ? "Got it now" : "Still shaky"}
                  </span>
                ) : (
                  <span className="flex shrink-0 gap-3 font-mono text-xs">
                    <button
                      type="button"
                      data-step-action
                      data-understanding-action
                      className="text-[var(--muted)] hover:text-[var(--ink)]"
                      onClick={() => session.markUnderstanding(row.id, true)}
                    >
                      Got it now
                    </button>
                    <button
                      type="button"
                      data-step-action
                      data-understanding-action
                      className="text-[var(--muted)] hover:text-[var(--ink)]"
                      onClick={() => session.markUnderstanding(row.id, false)}
                    >
                      Still shaky
                    </button>
                  </span>
                )}
              </div>
            );
          })}
        </div>
      ) : null}

      <label className="mt-8 block">
        <span className="desk-kicker">Optional note</span>
        <textarea
          className="mt-2 w-full resize-none rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
          rows={3}
          placeholder={lesson.reflectPrompt}
          value={session.jot}
          onChange={(event) => session.setJot(event.target.value)}
        />
      </label>

      <div className="desk-actions">
        {nextLesson ? (
          <Button
            data-step-action
            data-testid="next-lesson"
            onClick={() => onFinish("next")}
          >
            Next · {nextLesson.title}
          </Button>
        ) : null}
        <Button
          data-step-action
          variant={nextLesson ? "ghost" : "primary"}
          onClick={() => onFinish("home")}
        >
          Done
        </Button>
      </div>
    </section>
  );
}
