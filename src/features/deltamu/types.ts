import type { TeachVisualSpec } from "@/features/stem/sampleLessons";
import type { DifficultyLevel } from "./difficulty";

export type MathTier = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

/** Every tier the knowledge graph, vault, and diagnostic share. */
export const ALL_TIERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const satisfies readonly MathTier[];

export const MAX_TIER = 10 satisfies MathTier;

export type MathDomain =
  | "foundations"
  | "fractions-decimals"
  | "ratios-percents"
  | "pre-algebra"
  | "linear-algebra"
  | "geometry-data"
  | "algebra-2"
  | "trig-precalc"
  | "calculus"
  | "matrices-linear-algebra";

export type MasteryStatus = "locked" | "available" | "learning" | "mastered";

export type FluencyBand = "fast" | "steady" | "slow";

export interface WorkedExample {
  title: string;
  prompt: string;
  steps: string[];
  answer: string;
  /** Inline figure for this example. */
  diagram?: TeachVisualSpec;
}

export interface KnowledgeNode {
  id: string;
  title: string;
  shortTitle: string;
  tier: MathTier;
  domain: MathDomain;
  targetSeconds: number;
  xpValue: number;
  prerequisites: string[];
  lessonSlug?: string;
  idea: string;
  /** One-sentence Calculus I link. Inline `$...$` only. Omitted when there is no bridge. */
  calculusBridge?: string;
  formula?: string;
  /** Figure shown with the core idea on the learn card. */
  diagram?: TeachVisualSpec;
  workedExamples: [WorkedExample, WorkedExample];
}

/** How the learner must write an answer that is already numerically right. */
export type FormatConstraint =
  | "simplified-fraction"
  | "decimal"
  | "place-sum"
  | "canceled-quotient"
  | "factored-product"
  | "expanded-polynomial"
  | "standard-complex"
  | "simplified-radical"
  | "exact-trig"
  | "exact-radian"
  | "evaluated-exponent"
  | "evaluated-integer"
  | "evaluated-decimal";

/** A recognizable wrong answer, with a calm note on what slipped and why. */
export interface MistakePattern {
  id: string;
  /** Wrong answer this slip produces. */
  answer: string;
  /** Plain-English diagnosis. May include $-delimited math. */
  diagnosis: string;
}

export interface GeneratedProblem {
  id: string;
  nodeId: string;
  prompt: string;
  answer: string;
  acceptableAnswers: string[];
  choices: string[];
  hint: string;
  steps: string[];
  targetSeconds: number;
  formatConstraint?: FormatConstraint;
  /** Same-move family so a fresh twin keeps the identical pattern. */
  patternId?: string;
  /** Known slips for this exact problem, most specific first. */
  mistakePatterns?: MistakePattern[];
  /** Figure for the prompt and the wrong-answer breakdown. */
  diagram?: TeachVisualSpec;
  /**
   * ASCII `mathEval` expressions for the graph tool.
   * Omitted outside the allowlisted patterns. Never an empty `f`.
   */
  graphPreset?: { f: string; g?: string };
  /** Present only when the caller asked for a mastery ramp. */
  difficulty?: DifficultyLevel;
}

export interface NodeMastery {
  nodeId: string;
  status: Exclude<MasteryStatus, "locked">;
  /** Session mastery progress from 0 to 100. Reaching 100 marks the node mastered. */
  masteryScore: number;
  /** FSRS-inspired memory stability in days. */
  stabilityDays: number;
  reps: number;
  lapses: number;
  lastReviewedAt: number | null;
  dueAt: number | null;
  avgResponseMs: number | null;
  updatedAt: number;
  /** Preserved once mastered so dropping below 100 on review cannot re-farm mastery XP. */
  everMastered?: boolean;
  /** True when a mastered topic lapsed on review or quiz and needs a clean unassisted rep. */
  needsRepair?: boolean;
}

export interface StudyEvent {
  id: string;
  nodeId: string;
  kind: "lesson" | "review" | "diagnostic" | "quiz";
  correct: boolean;
  responseMs: number;
  fluency: FluencyBand;
  xpEarned: number;
  createdAt: number;
}

/** One repeated slip Mentor Mode has already named. */
export interface MistakeSlip {
  patternId: string;
  nodeId: string;
  diagnosis: string;
  count: number;
  lastSeenAt: number;
  /** Clears paid against this slip. Omitted when 0. Never exceeds `count`. */
  repaired?: number;
  /** Problem generator pattern family that produced this slip, for targeted repair. */
  problemPatternId?: string;
}

export interface TaskItem {
  id: string;
  kind: "diagnostic" | "review" | "lesson" | "quiz";
  title: string;
  subtitle: string;
  href: string;
  nodeId?: string;
  estMinutes: number;
  xpReward: number;
  priorityScore: number;
  badge: string;
}

export interface DiagnosticAnswerRecord {
  nodeId: string;
  tier: MathTier;
  outcome: "correct-fast" | "correct-slow" | "incorrect" | "skipped";
  responseMs: number;
}

export interface DiagnosticResult {
  completedAt: number;
  masteredNodeIds: string[];
  frontierNodeIds: string[];
  records: DiagnosticAnswerRecord[];
}

export interface DeltaMuState {
  version: 1;
  dailyGoalXp: number;
  diagnosticCompletedAt: number | null;
  mastery: Record<string, NodeMastery>;
  events: StudyEvent[];
  /** Known slips. Absent on older backups; readers default it to []. */
  mistakeHistory: MistakeSlip[];
  /** Monotonic cumulative XP so trimming `events` at 500 never lowers lifetime XP or level. */
  lifetimeXp?: number;
  /** Timestamp map of permanently earned badges so earned trophies are never revoked. */
  earnedBadges?: Record<string, number>;
  updatedAt: number;
}
