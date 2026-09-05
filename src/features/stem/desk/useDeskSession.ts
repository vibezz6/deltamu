"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  practiceExplanation,
  practicePrompt,
  practiceSolution,
  type PracticeItem,
  type PureLesson,
} from "@/features/stem/sampleLessons";
import { compileQueue, insertMissRep, type DeskItem } from "@/features/stem/desk/compileQueue";
import {
  clearCursor,
  preferCursor,
  readCursor,
  writeCursor,
  type CursorStore,
  type DeskCursor,
} from "@/features/stem/desk/cursor";
import type { LessonCompletion, ProveItAttempt, SessionStats } from "@/features/stem/desk/types";
import { inferMistakeType } from "@/features/stem/srs";

export type AttemptVerdict = "ok" | "miss";

interface Args {
  lesson: PureLesson;
  store?: CursorStore | null;
  initialCursor?: DeskCursor | null;
  onCursor?: (cursor: DeskCursor | null) => void;
  onComplete?: (stats: SessionStats, completion: LessonCompletion) => void;
  onAbandon?: () => void;
}

function withExtras(lesson: PureLesson, extras: PracticeItem[]): DeskItem[] {
  return extras.reduce((queue, miss) => insertMissRep(queue, miss), compileQueue(lesson));
}

function asAttempt(item: DeskItem | undefined): PracticeItem | null {
  return item?.kind === "attempt" ? item.item : null;
}

export function useDeskSession({
  lesson,
  store,
  initialCursor = null,
  onCursor,
  onComplete,
  onAbandon,
}: Args) {
  const startedAt = useRef(Date.now());
  const hydrated = useRef(false);

  const initial = useMemo(() => {
    const cursor = preferCursor(
      initialCursor,
      readCursor(lesson.slug, store ?? undefined),
    );
    const extras = cursor?.extraReps ?? [];
    const queue = withExtras(lesson, extras);
    const max = Math.max(0, queue.length - 1);
    return {
      queue,
      extras,
      index: cursor ? Math.min(Math.max(0, cursor.index), max) : 0,
      closed: Boolean(cursor?.closed && cursor.index >= max),
      revealed: cursor?.revealed ?? {},
      selected: cursor?.selected ?? {},
      verdicts: cursor?.verdicts ?? {},
    };
    // store identity is caller-owned; lesson.slug is the restore key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson, lesson.slug, initialCursor]);

  const [queue, setQueue] = useState<DeskItem[]>(initial.queue);
  const [extras, setExtras] = useState<PracticeItem[]>(initial.extras);
  const [index, setIndex] = useState(initial.index);
  const [closed, setClosed] = useState(initial.closed);
  const [revealedMap, setRevealedMap] = useState<Record<string, boolean>>(initial.revealed);
  const [selectedMap, setSelectedMap] = useState<Record<string, number>>(initial.selected);
  const [verdicts, setVerdicts] = useState<Record<string, AttemptVerdict>>(initial.verdicts);
  const [understanding, setUnderstanding] = useState<Record<string, "understood" | "shaky">>({});
  const [showPause, setShowPause] = useState(false);

  const queueRef = useRef(queue);
  const indexRef = useRef(index);
  const closedRef = useRef(closed);
  const revealedRef = useRef(revealedMap);
  const selectedRef = useRef(selectedMap);
  const verdictsRef = useRef(verdicts);
  queueRef.current = queue;
  indexRef.current = index;
  closedRef.current = closed;
  revealedRef.current = revealedMap;
  selectedRef.current = selectedMap;
  verdictsRef.current = verdicts;

  const item = closed ? null : (queue[index] ?? null);

  const persist = useCallback(
    (next: Partial<DeskCursor> & { extras?: PracticeItem[]; revealed?: Record<string, boolean>; selected?: Record<string, number>; verdicts?: Record<string, AttemptVerdict>; index?: number; closed?: boolean; queue?: DeskItem[] }) => {
      const payload: DeskCursor = {
        v: 1,
        slug: lesson.slug,
        index: next.index ?? index,
        closed: next.closed ?? closed,
        revealed: next.revealed ?? revealedMap,
        selected: next.selected ?? selectedMap,
        verdicts: next.verdicts ?? verdicts,
        extraReps: next.extras ?? extras,
      };
      writeCursor(payload, store ?? undefined);
      onCursor?.(payload);
    },
    [lesson.slug, index, closed, revealedMap, selectedMap, verdicts, extras, store, onCursor],
  );

  useEffect(() => {
    if (!hydrated.current) {
      hydrated.current = true;
      return;
    }
    persist({});
  }, [index, closed, revealedMap, selectedMap, verdicts, extras, persist]);

  const currentItem = (): DeskItem | null => {
    if (closedRef.current) return null;
    return queueRef.current[indexRef.current] ?? null;
  };

  const jumpTo = useCallback((nextIndex: number) => {
    const max = Math.max(0, queueRef.current.length - 1);
    const clamped = Math.min(Math.max(0, nextIndex), max);
    closedRef.current = false;
    indexRef.current = clamped;
    setClosed(false);
    setIndex(clamped);
  }, []);

  const markRevealed = (id: string) => {
    if (revealedRef.current[id]) return;
    const next = { ...revealedRef.current, [id]: true };
    revealedRef.current = next;
    setRevealedMap(next);
  };

  const revealWorked = () => {
    const current = currentItem();
    if (!current || current.kind !== "worked") return;
    markRevealed(current.id);
  };

  const markAttempt = (verdict: AttemptVerdict) => {
    const current = currentItem();
    if (!current || current.kind !== "attempt") return;
    if (verdictsRef.current[current.id] !== undefined) return;

    const nextVerdicts = { ...verdictsRef.current, [current.id]: verdict };
    verdictsRef.current = nextVerdicts;
    setVerdicts(nextVerdicts);
    markRevealed(current.id);

    if (verdict === "miss") {
      const miss = asAttempt(current);
      if (!miss) return;
      const nextQueue = insertMissRep(queueRef.current, miss);
      queueRef.current = nextQueue;
      setQueue(nextQueue);
      setExtras((prev) => {
        const already = prev.some((p) => practicePrompt(p) === practicePrompt(miss));
        return already ? prev : [...prev, miss];
      });
    }
  };

  const selectOption = (optionIndex: number) => {
    const current = currentItem();
    if (!current || current.kind !== "check") return;
    if (revealedRef.current[current.id]) return;
    const nextSelected = { ...selectedRef.current, [current.id]: optionIndex };
    selectedRef.current = nextSelected;
    setSelectedMap(nextSelected);
  };

  const checkMc = () => {
    const current = currentItem();
    if (!current || current.kind !== "check") return;
    if (revealedRef.current[current.id]) return;
    if (selectedRef.current[current.id] === undefined) return;
    markRevealed(current.id);
  };

  const openOnDesk = (kind: DeskItem["kind"]) => kind === "teach" || kind === "worked";

  const canAdvance = (() => {
    if (!item) return false;
    if (openOnDesk(item.kind)) return true;
    return Boolean(revealedMap[item.id]);
  })();

  const next = () => {
    if (closedRef.current) return;
    const current = currentItem();
    if (!current) return;
    if (!openOnDesk(current.kind) && !revealedRef.current[current.id]) return;
    if (indexRef.current >= queueRef.current.length - 1) {
      closedRef.current = true;
      setClosed(true);
      return;
    }
    const nextIndex = indexRef.current + 1;
    indexRef.current = nextIndex;
    setIndex(nextIndex);
  };

  const missedChecks = queue.filter((row) => {
    if (row.kind !== "check") return false;
    if (!revealedMap[row.id]) return false;
    return selectedMap[row.id] !== row.quiz.correct;
  });

  const markUnderstanding = (id: string, understood: boolean) => {
    if (understanding[id] !== undefined) return;
    setUnderstanding((prev) => ({ ...prev, [id]: understood ? "understood" : "shaky" }));
  };

  const elapsedSeconds = () => Math.max(0, Math.round((Date.now() - startedAt.current) / 1000));

  const buildCompletion = (): LessonCompletion => {
    const attempts: ProveItAttempt[] = queue.flatMap((row) => {
      if (row.kind !== "check") return [];
      if (!revealedMap[row.id] || selectedMap[row.id] === undefined) return [];
      const isCorrect = selectedMap[row.id] === row.quiz.correct;
      return [
        {
          proveItIndex: row.proveItIndex,
          isCorrect,
          selected: selectedMap[row.id] ?? null,
          confidence: null,
          mistakeType: isCorrect ? null : inferMistakeType(row.quiz.topic ?? row.quiz.q),
          understood: isCorrect ? null : understanding[row.id] === "understood",
        },
      ];
    });
    const quizTotal = queue.filter((row) => row.kind === "check").length;
    const quizScore = attempts.filter((a) => a.isCorrect).length;
    const scorePercent = quizTotal > 0 ? Math.round((quizScore / quizTotal) * 100) : 0;
    return {
      timeSpentSeconds: elapsedSeconds(),
      scorePercent,
      attempts,
    };
  };

  const buildStats = (): SessionStats => {
    const completion = buildCompletion();
    const quizTotal = queue.filter((row) => row.kind === "check").length;
    const quizScore = completion.attempts.filter((a) => a.isCorrect).length;
    const graded = Object.keys(verdicts).length + completion.attempts.length;
    const correct =
      Object.values(verdicts).filter((v) => v === "ok").length + quizScore;
    return {
      quizScore,
      quizTotal,
      accuracy: graded > 0 ? Math.round((correct / graded) * 100) : 0,
      timeSeconds: elapsedSeconds(),
      topMistakeType: null,
    };
  };

  const finish = () => {
    if (!closed) return;
    const stats = buildStats();
    const completion = buildCompletion();
    clearCursor(lesson.slug, store ?? undefined);
    onCursor?.(null);
    onComplete?.(stats, completion);
  };

  const leave = () => {
    persist({});
    setShowPause(false);
    onAbandon?.();
  };

  return {
    queue,
    index,
    total: queue.length,
    item,
    closed,
    canFinish: closed,
    canAdvance,
    revealed: item ? Boolean(revealedMap[item.id]) : false,
    selected: item ? selectedMap[item.id] : undefined,
    verdict: item ? verdicts[item.id] : undefined,
    showPause,
    setShowPause,
    understanding,
    missedChecks,
    jumpTo,
    next,
    revealWorked,
    markAttempt,
    selectOption,
    checkMc,
    markUnderstanding,
    finish,
    leave,
    keepGoing: () => setShowPause(false),
    buildCompletion,
    buildStats,
    solution:
      item?.kind === "worked"
        ? item.example.solution
        : item?.kind === "attempt"
          ? practiceSolution(item.item)
          : item?.kind === "check"
            ? item.quiz.options[item.quiz.correct]
            : undefined,
    explanation:
      item?.kind === "worked"
        ? item.example.explanation
        : item?.kind === "attempt"
          ? practiceExplanation(item.item)
          : item?.kind === "check"
            ? item.quiz.explain
            : item?.kind === "teach"
              ? item.beat.takeaway
              : undefined,
  };
}
