import type { LessonWithProblems, Problem } from "@/lib/content/queries";
import type {
  PureLesson,
  PracticeItem,
  WorkedExample,
  QuizItem,
  TeachBeat,
} from "@/features/stem/sampleLessons";
import { subjectForLessonSlug } from "@/lib/plan/topics";

/**
 * The authored shape stored in `lessons.content` (jsonb).
 *
 * Everything here is the *teaching* content (no SRS linkage). The Prove-It
 * `quiz` is intentionally NOT stored here — it is derived from the lesson's
 * seeded `problems` rows so a missed Prove-It maps to a real `problems.id` for
 * the spaced-repetition queue (see {@link dbLessonToPureLesson} and
 * `persistence.ts`). Placeholder/un-authored lessons use a different shape
 * (a `blocks` array) and therefore yield no `concept`, which keeps them gated
 * behind the "Coming soon" fallback until real content is authored.
 */
export interface LessonContent {
  hook?: string;
  concept?: string;
  teach?: TeachBeat[];
  workedExamples?: WorkedExample[];
  tryIt?: PracticeItem[];
  practice?: PracticeItem[];
  pitfalls?: string[];
  reflectPrompt?: string;
}

/** The seeded `answer` jsonb for a multiple-choice problem. */
interface MultipleChoiceAnswer {
  correct_index?: number;
}

/**
 * Convert one seeded multiple-choice problem into a Prove-It {@link QuizItem},
 * or `null` when the row can't be rendered as a single-answer MC question.
 */
function problemToQuizItem(problem: Problem): QuizItem | null {
  if (problem.kind !== "multiple_choice") return null;

  const options = Array.isArray(problem.choices)
    ? (problem.choices as unknown[]).filter(
        (c): c is string => typeof c === "string",
      )
    : [];
  if (options.length < 2) return null;

  const answer = (problem.answer ?? {}) as MultipleChoiceAnswer;
  const correct =
    typeof answer.correct_index === "number" &&
    answer.correct_index >= 0 &&
    answer.correct_index < options.length
      ? answer.correct_index
      : 0;

  return {
    q: problem.prompt,
    options,
    correct,
    explain: problem.explanation ?? "",
  };
}

/**
 * Basic validator for lesson content shape. Enforces Claude-style minimums
 * (3+ teach beats preferred, visuals where logical, object practice preferred).
 * Used for future authoring and audits.
 */
export function isValidLessonContent(content: Record<string, unknown>): { valid: boolean; issues: string[] } {
  const issues: string[] = [];
  if (!content?.concept) issues.push("missing concept");
  const teach = (content?.teach as unknown[]) || [];
  if (teach.length < 3) issues.push(`only ${teach.length} teach beats (target 3)`);
  const worked = (content?.workedExamples as unknown[]) || [];
  if (worked.length < 3) issues.push("need 3+ workedExamples");
  const tryIt = (content?.tryIt as unknown[]) || [];
  if (tryIt.length < 1) issues.push("need at least 1 tryIt");
  // Note: full audit would check visuals on suitable topics, object vs string practice, etc.
  return { valid: issues.length === 0, issues };
}

/**
 * Map a published DB lesson (+ its ordered problems) onto the {@link PureLesson}
 * shape the deep-work player consumes — the bridge that lets the player run the
 * whole seeded catalog, not just the bundled samples.
 *
 * Returns `null` (so the caller can fall back to the "Coming soon" placeholder)
 * unless the lesson carries the minimum authored content needed to run the loop
 * end to end:
 *   - a `concept` and at least one worked example (Learn → Guided),
 *   - at least one `tryIt` item (You-try cannot be left empty), and
 *   - at least one Prove-It question derived from its problems.
 *
 * Prove-It mapping: the `quiz` is built from the lesson's `problems` IN
 * `sort_order`, taking the leading run of convertible (multiple-choice) rows.
 * Because the persistence layer maps `proveItIndex → orderedProblemIds[index]`
 * over ALL problems in the same order, taking a leading prefix keeps quiz index
 * `i` aligned with problem `i` — a non-convertible row stops the run rather than
 * silently shifting indices and mis-scheduling reviews.
 */
export function dbLessonToPureLesson(lesson: LessonWithProblems): PureLesson | null {
  const content = (lesson.content ?? {}) as LessonContent;

  const concept = typeof content.concept === "string" ? content.concept.trim() : "";
  const workedExamples = Array.isArray(content.workedExamples)
    ? content.workedExamples
    : [];
  if (!concept || workedExamples.length === 0) return null;

  const tryIt = Array.isArray(content.tryIt) ? content.tryIt : [];
  if (tryIt.length === 0) return null;

  // Optional runtime check (logs issues for authoring feedback)
  const validation = isValidLessonContent(content as Record<string, unknown>);
  if (!validation.valid) {
    // In production could be silent; for dev/audits surface
    console.warn(`Lesson ${lesson.slug} content issues:`, validation.issues);
  }

  // Build the Prove-It quiz from problems in order; stop at the first row that
  // can't be a single-answer MC question to preserve index alignment.
  const ordered = [...(lesson.problems ?? [])].sort(
    (a, b) => a.sort_order - b.sort_order,
  );
  const quiz: QuizItem[] = [];
  for (const problem of ordered) {
    const item = problemToQuizItem(problem);
    if (!item) break;
    quiz.push(item);
  }
  if (quiz.length === 0) return null;

  const hook =
    typeof content.hook === "string" && content.hook.trim()
      ? content.hook
      : lesson.summary ?? "";
  const reflectPrompt =
    typeof content.reflectPrompt === "string" && content.reflectPrompt.trim()
      ? content.reflectPrompt
      : `In your own words, what is the key idea behind ${lesson.title}?`;

  return {
    id: lesson.id,
    slug: lesson.slug,
    focus: subjectForLessonSlug(lesson.slug) ?? "math",
    title: lesson.title,
    hook,
    concept,
    teach: Array.isArray(content.teach) ? content.teach : undefined,
    workedExamples,
    tryIt,
    practice: Array.isArray(content.practice) ? content.practice : [],
    pitfalls: Array.isArray(content.pitfalls) ? content.pitfalls : [],
    reflectPrompt,
    quiz,
  };
}
