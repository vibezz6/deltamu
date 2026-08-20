import {
  practicePrompt,
  type PracticeItem,
  type PureLesson,
  type QuizItem,
  type TeachBeat,
  type WorkedExample,
} from "@/features/stem/sampleLessons";
import { missKey } from "@/features/stem/selfReport";

export type DeskItem =
  | { id: string; kind: "teach"; beat: TeachBeat }
  | { id: string; kind: "worked"; example: WorkedExample }
  | { id: string; kind: "attempt"; item: PracticeItem; source: "try" | "rep" }
  | { id: string; kind: "check"; quiz: QuizItem; proveItIndex: number };

/** One idea: beat 0, plus the first picture in the lesson if beat 0 has none. */
export function selectTeachBeat(lesson: PureLesson): TeachBeat {
  const beats = lesson.teach && lesson.teach.length > 0 ? lesson.teach : [{ body: lesson.concept }];
  const primary = beats[0];
  if (primary.visual) return primary;
  const pictured = beats.find((beat) => beat.visual);
  return pictured?.visual ? { ...primary, visual: pictured.visual } : primary;
}

/** Compile a sitting: one idea, one worked, one try, one check. */
export function compileQueue(lesson: PureLesson): DeskItem[] {
  const items: DeskItem[] = [{ id: "teach-0", kind: "teach", beat: selectTeachBeat(lesson) }];

  const worked = lesson.workedExamples[0];
  if (worked) {
    items.push({ id: "worked-0", kind: "worked", example: worked });
  }

  const tryIt = lesson.tryIt[0];
  if (tryIt !== undefined) {
    items.push({ id: "try-0", kind: "attempt", item: tryIt, source: "try" });
  }

  const quiz = lesson.quiz[0];
  if (quiz) {
    items.push({ id: "check-0", kind: "check", quiz, proveItIndex: 0 });
  }

  return items;
}

function missRepId(item: PracticeItem): string {
  return `rep-miss-${missKey(item)}`;
}

/** Insert a session miss as a rep immediately before the first check. */
export function insertMissRep(queue: DeskItem[], miss: PracticeItem): DeskItem[] {
  const id = missRepId(miss);
  if (queue.some((item) => item.id === id)) return queue;

  const next: DeskItem = { id, kind: "attempt", item: miss, source: "rep" };
  const checkIdx = queue.findIndex((item) => item.kind === "check");
  if (checkIdx === -1) return [...queue, next];
  return [...queue.slice(0, checkIdx), next, ...queue.slice(checkIdx)];
}

export function itemStem(item: DeskItem): string {
  switch (item.kind) {
    case "teach":
      return item.beat.title ?? item.beat.body;
    case "worked":
      return item.example.problem;
    case "attempt":
      return practicePrompt(item.item);
    case "check":
      return item.quiz.q;
  }
}
