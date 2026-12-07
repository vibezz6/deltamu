/**
 * Knowledge-point boundaries for a first lesson.
 * Thresholds match the mastery difficulty ramp: below 35, through 74, then 75 up.
 */

export type KnowledgePoint = 1 | 2 | 3;
export type InterludeStage = 2 | 3;

export type SeenInterludes = {
  point2: boolean;
  point3: boolean;
};

export const STAGE_STRIP_LABELS = ["Point 1", "Point 2", "Point 3"] as const;

export type LessonAdvance =
  | { kind: "complete"; seen: SeenInterludes }
  | { kind: "drill"; seen: SeenInterludes }
  | { kind: "interlude"; stage: InterludeStage; seen: SeenInterludes };

export function knowledgePointForMastery(score: number): KnowledgePoint {
  if (score < 35) return 1;
  if (score < 75) return 2;
  return 3;
}

export function activeKnowledgePoint(input: {
  phase: "learn" | "interlude" | "drill";
  masteryScore: number;
  interludeStage?: InterludeStage;
}): KnowledgePoint {
  if (input.phase === "learn") return 1;
  if (input.phase === "interlude") return input.interludeStage ?? 2;
  return knowledgePointForMastery(input.masteryScore);
}

export function interludeOnAdvance(input: {
  mode: "lesson" | "review" | "quiz" | "slips";
  goalReached: boolean;
  scoreBefore: number;
  scoreAfter: number;
  seen: SeenInterludes;
}): LessonAdvance {
  if (input.goalReached) return { kind: "complete", seen: input.seen };
  if (input.mode !== "lesson") return { kind: "drill", seen: input.seen };
  if (
    input.scoreBefore < 35 &&
    input.scoreAfter >= 35 &&
    input.scoreAfter < 75 &&
    !input.seen.point2
  ) {
    return {
      kind: "interlude",
      stage: 2,
      seen: { ...input.seen, point2: true },
    };
  }
  if (
    input.scoreBefore < 75 &&
    input.scoreAfter >= 75 &&
    input.scoreAfter < 100 &&
    !input.seen.point3
  ) {
    return {
      kind: "interlude",
      stage: 3,
      seen: { ...input.seen, point3: true },
    };
  }
  return { kind: "drill", seen: input.seen };
}
