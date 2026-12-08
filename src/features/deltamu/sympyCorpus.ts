import { checkMathAnswer } from "./answerCheck";
import type { DifficultyLevel } from "./difficulty";
import {
  FORCED_PATTERN_NODE,
  generatePinned,
  generateProblem,
  getRegisteredGeneratorIds,
} from "./generators";
import type { GeneratedProblem } from "./types";

/** One learner string compared with the canonical answer, without a format constraint. */
export interface SympyCheckItem {
  value: string;
  unconstrained: boolean;
}

/** A mentor slip, with the same unconstrained grade as `checkMathAnswer`. */
export interface SympySlipItem {
  id: string;
  answer: string;
  unconstrained: boolean;
}

export interface SympyCorpusRow {
  id: string;
  nodeId: string;
  seed: number;
  difficulty: 1 | 2 | 3 | null;
  patternId: string | null;
  formatConstraint: string | null;
  answer: string;
  acceptableAnswers: SympyCheckItem[];
  distractors: SympyCheckItem[];
  slips: SympySlipItem[];
}

/**
 * Difficulty that actually pins each forced family.
 * Core lesson patterns and the calculus mentor pins use d=2.
 * `canceled-limit` is the limits learn pattern and is pinned at d=1.
 */
const FORCED_PATTERN_DIFFICULTY: Record<string, DifficultyLevel> = {
  "place-value-expanded": 2,
  "equivalent-numerator": 2,
  "difference-quotient": 2,
  "canceled-limit": 1,
  "ftc-both-bounds": 2,
  "interval-extremum": 2,
};

const DIFFICULTIES: (DifficultyLevel | undefined)[] = [1, 2, 3, undefined];

function forcedDifficulty(patternId: string): DifficultyLevel {
  const level = FORCED_PATTERN_DIFFICULTY[patternId];
  if (level === undefined) {
    throw new Error(`No difficulty registered for forced pattern "${patternId}"`);
  }
  return level;
}

function grade(value: string, answer: string): boolean {
  return checkMathAnswer(value, answer);
}

function toRow(
  problem: GeneratedProblem,
  seed: number,
  difficulty: DifficultyLevel | null,
  forcedPatternId: string | null,
): SympyCorpusRow {
  const answer = problem.answer;
  return {
    id: forcedPatternId ? `${problem.id}:${forcedPatternId}` : problem.id,
    nodeId: problem.nodeId,
    seed,
    difficulty,
    patternId: problem.patternId ?? forcedPatternId,
    formatConstraint: problem.formatConstraint ?? null,
    answer,
    acceptableAnswers: problem.acceptableAnswers.map((value) => ({
      value,
      unconstrained: grade(value, answer),
    })),
    distractors: problem.choices
      .filter((choice) => choice !== answer)
      .map((value) => ({
        value,
        unconstrained: grade(value, answer),
      })),
    slips: (problem.mistakePatterns ?? []).map((slip) => ({
      id: slip.id,
      answer: slip.answer,
      unconstrained: grade(slip.answer, answer),
    })),
  };
}

/** Every registered generator, four difficulties, and each forced pattern. Seeds stay explicit. */
export function buildSympyCorpus(seeds: number[]): SympyCorpusRow[] {
  const rows: SympyCorpusRow[] = [];
  for (const nodeId of getRegisteredGeneratorIds()) {
    for (const difficulty of DIFFICULTIES) {
      for (const seed of seeds) {
        rows.push(
          toRow(generateProblem(nodeId, seed, difficulty), seed, difficulty ?? null, null),
        );
      }
    }
  }
  for (const [patternId, nodeId] of Object.entries(FORCED_PATTERN_NODE)) {
    const difficulty = forcedDifficulty(patternId);
    for (const seed of seeds) {
      rows.push(
        toRow(generatePinned(nodeId, seed, difficulty, patternId), seed, difficulty, patternId),
      );
    }
  }
  return rows;
}
