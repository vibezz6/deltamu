import { checkMathAnswer } from "./answerCheck";
import { generateProblem } from "./generators";
import type { GeneratedProblem, MistakePattern } from "./types";

export interface MistakeDiagnosis {
  patternId: string;
  diagnosis: string;
}

/**
 * Match a wrong answer to a known slip on this problem.
 * Returns null when the answer is correct, or when it is not a known pattern.
 */
export function diagnoseMistake(
  problem: Pick<
    GeneratedProblem,
    "answer" | "acceptableAnswers" | "formatConstraint" | "mistakePatterns"
  >,
  userAnswer: string,
): MistakeDiagnosis | null {
  const trimmed = userAnswer.trim();
  if (!trimmed) return null;
  if (
    checkMathAnswer(
      trimmed,
      problem.answer,
      problem.acceptableAnswers,
      problem.formatConstraint,
    )
  ) {
    return null;
  }

  const patterns: MistakePattern[] = problem.mistakePatterns ?? [];
  for (const pattern of patterns) {
    if (
      checkMathAnswer(
        pattern.answer,
        problem.answer,
        problem.acceptableAnswers,
        problem.formatConstraint,
      )
    ) {
      continue;
    }
    if (checkMathAnswer(trimmed, pattern.answer)) {
      return { patternId: pattern.id, diagnosis: pattern.diagnosis };
    }
  }
  return null;
}

/**
 * A new problem of the same node and, when tagged, the same pattern.
 * Numbers and prompt change so the learner can lock the fix in.
 */
export function generateFreshTwin(
  problem: GeneratedProblem,
  seed: number,
): GeneratedProblem {
  const base = seed >>> 0;
  let differentPrompt: GeneratedProblem | null = null;

  for (let i = 1; i <= 80; i++) {
    const next = generateProblem(
      problem.nodeId,
      (base + i * 7919) >>> 0,
      problem.difficulty,
      problem.patternId,
    );
    if (next.prompt === problem.prompt) continue;
    if (!problem.patternId || next.patternId === problem.patternId) return next;
    if (!differentPrompt) differentPrompt = next;
  }

  return (
    differentPrompt ??
    generateProblem(
      problem.nodeId,
      (base + 104729) >>> 0,
      problem.difficulty,
      problem.patternId,
    )
  );
}
