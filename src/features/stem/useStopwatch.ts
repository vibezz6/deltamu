import { useState, useEffect, useCallback, useRef } from "react";

interface StopwatchConfig {
  /** Seconds to start from (default 0). */
  initialTime?: number;
  /** Optional soft target in seconds — informational only, never a countdown. */
  targetTime?: number;
  autoStart?: boolean;
}

interface StopwatchState {
  time: number;
  isRunning: boolean;
  isPaused: boolean;
}

/**
 * useStopwatch — a calm COUNT-UP timer. Ported from the Vite app's useTimer
 * (v1.0.0-vite) but trimmed to count-up only: there is no countdown and no
 * lock-in. It simply accumulates elapsed seconds while running; the lesson
 * reports `time` on completion. An optional `targetTime` is carried for display
 * only (a quiet "aim for ~Xm"), and never stops or pressures the learner.
 */
export function useStopwatch({ initialTime = 0, autoStart = false }: StopwatchConfig = {}) {
  const [state, setState] = useState<StopwatchState>({
    time: initialTime,
    isRunning: false,
    isPaused: false,
  });

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearTimerInterval = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const tick = useCallback(() => {
    setState((prev) => ({ ...prev, time: prev.time + 1 }));
  }, []);

  const start = useCallback(() => {
    setState((prev) => {
      if (prev.isRunning) return prev;
      return { ...prev, isRunning: true, isPaused: false };
    });
  }, []);

  const pause = useCallback(() => {
    setState((prev) => (prev.isRunning ? { ...prev, isRunning: false, isPaused: true } : prev));
  }, []);

  const resume = useCallback(() => {
    setState((prev) => (prev.isPaused ? { ...prev, isRunning: true, isPaused: false } : prev));
  }, []);

  const reset = useCallback(() => {
    clearTimerInterval();
    setState({ time: initialTime, isRunning: false, isPaused: false });
  }, [clearTimerInterval, initialTime]);

  // Drive the interval purely from `isRunning` so it survives re-renders and
  // cleans up on unmount (no leaked intervals — important in a client island).
  useEffect(() => {
    if (!state.isRunning) return;
    intervalRef.current = setInterval(tick, 1000);
    return () => clearTimerInterval();
  }, [state.isRunning, tick, clearTimerInterval]);

  useEffect(() => {
    if (autoStart) start();
  }, [autoStart, start]);

  const minutes = Math.floor(state.time / 60);
  const seconds = state.time % 60;
  const formattedTime = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  return { ...state, formattedTime, start, pause, resume, reset };
}
