import { checkMathAnswer } from "./answerCheck";
import type { GeneratedProblem } from "./types";

export type QuickCheckGrade = "correct" | "incorrect" | "empty";

/**
 * Seed for one drill item. `seedBase` is drawn from 1..100_000, so index 0
 * stays under 110_000 for every current node id.
 */
export function drillProblemSeed(seedBase: number, nodeId: string, questionIndex: number): number {
  return seedBase + questionIndex * 7919 + nodeId.length * 97;
}

/**
 * Learn-card seed. Depends only on `nodeId`, so the server and the browser
 * render the same problem. The result is always at least 200_000, above every
 * fresh drill seed (`seedBase` in 1..100_000, question index 0).
 */
export function quickCheckSeed(nodeId: string): number {
  let hash = 2166136261;
  for (let i = 0; i < nodeId.length; i += 1) {
    hash ^= nodeId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return 200_000 + ((hash >>> 0) % 800_000);
}

export function gradeQuickCheck(
  input: string,
  problem: Pick<GeneratedProblem, "answer" | "acceptableAnswers" | "formatConstraint">,
): QuickCheckGrade {
  if (!input.trim()) return "empty";
  return checkMathAnswer(
    input,
    problem.answer,
    problem.acceptableAnswers,
    problem.formatConstraint,
  )
    ? "correct"
    : "incorrect";
}
