export type DifficultyLevel = 1 | 2 | 3;

/** Warm-up below 35, Core through 74, Mastery check from 75 up. */
export function difficultyForMastery(masteryScore: number): DifficultyLevel {
  if (masteryScore < 35) return 1;
  if (masteryScore < 75) return 2;
  return 3;
}

export function difficultyLabel(level: DifficultyLevel): "Warm-up" | "Core" | "Mastery check" {
  if (level === 1) return "Warm-up";
  if (level === 2) return "Core";
  return "Mastery check";
}
