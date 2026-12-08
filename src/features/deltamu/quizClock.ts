export interface QuizCountdown {
  remainingMs: number;
  expired: boolean;
  urgent: boolean;
}

/** Enough time for a fast or steady solve; stuck attempts still expire. */
export function quizQuestionLimitMs(targetSeconds: number): number {
  return Math.max(30, Math.round(Math.max(10, targetSeconds) * 2)) * 1000;
}

export function quizCountdown(params: {
  startedAt: number;
  limitMs: number;
  now: number;
}): QuizCountdown {
  const elapsed = Math.max(0, params.now - params.startedAt);
  const remainingMs = Math.max(0, params.limitMs - elapsed);
  const expired = remainingMs === 0;
  const urgent = remainingMs > 0 && remainingMs <= 5_000;
  return { remainingMs, expired, urgent };
}

/** Ceil to whole seconds and render `m:ss` (for example `0:36`, `1:30`). */
export function formatQuizCountdown(remainingMs: number): string {
  const totalSeconds = Math.ceil(Math.max(0, remainingMs) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}
