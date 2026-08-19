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

function firstTeach(lesson: PureLesson): TeachBeat {
  if (lesson.teach && lesson.teach.length > 0) return lesson.teach[0];
  return { body: lesson.concept };
}

/** Compile a lesson: one idea, one worked, the tries, then checks. */
export function compileQueue(lesson: PureLesson): DeskItem[] {
  const items: DeskItem[] = [{ id: "teach-0", kind: "teach", beat: firstTeach(lesson) }];

  const worked = lesson.workedExamples[0];
  if (worked) {
    items.push({ id: "worked-0", kind: "worked", example: worked });
  }

  lesson.tryIt.forEach((item, i) => {
    items.push({ id: `try-${i}`, kind: "attempt", item, source: "try" });
  });

  lesson.quiz.forEach((quiz, i) => {
    items.push({ id: `check-${i}`, kind: "check", quiz, proveItIndex: i });
  });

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
