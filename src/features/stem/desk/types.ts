import type { Confidence } from "@/features/stem/calibration";
import type { MistakeType } from "@/features/stem/useMistakeTracker";

export interface SessionStats {
  quizScore: number;
  quizTotal: number;
  accuracy: number;
  timeSeconds: number;
  topMistakeType: string | null;
}

export interface ProveItAttempt {
  proveItIndex: number;
  isCorrect: boolean;
  selected: number | null;
  confidence: Confidence | null;
  mistakeType: MistakeType | null;
  understood: boolean | null;
}

export interface LessonCompletion {
  timeSpentSeconds: number;
  scorePercent: number;
  attempts: ProveItAttempt[];
}
