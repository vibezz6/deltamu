import { useState, useEffect, useCallback, useRef } from 'react';

interface TimerConfig {
  initialTime?: number; // seconds
  direction?: 'up' | 'down';
  targetTime?: number;
  autoStart?: boolean;
}

interface TimerState {
  time: number;
  isRunning: boolean;
  isPaused: boolean;
  isComplete: boolean;
}

export const useTimer = ({
  initialTime = 0,
  direction = 'up',
  targetTime,
  autoStart = false,
}: TimerConfig = {}) => {
  const [state, setState] = useState<TimerState>({
    time: initialTime,
    isRunning: false,
    isPaused: false,
    isComplete: false,
  });

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);
  const pausedTimeRef = useRef<number>(0);

  const clearTimerInterval = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const tick = useCallback(() => {
    setState((prev) => {
      if (direction === 'up') {
        const newTime = prev.time + 1;
        if (targetTime && newTime >= targetTime) {
          clearTimerInterval();
          return { ...prev, time: targetTime, isRunning: false, isComplete: true };
        }
        return { ...prev, time: newTime };
      } else {
        const newTime = prev.time - 1;
        if (newTime <= 0) {
          clearTimerInterval();
          return { ...prev, time: 0, isRunning: false, isComplete: true };
        }
        return { ...prev, time: newTime };
      }
    });
  }, [direction, targetTime, clearTimerInterval]);

  const start = useCallback(() => {
    if (state.isRunning || state.isComplete) return;

    clearTimerInterval();
    startTimeRef.current = Date.now() - (pausedTimeRef.current || 0);

    intervalRef.current = setInterval(tick, 1000);

    setState((prev) => ({ ...prev, isRunning: true, isPaused: false }));
  }, [state.isRunning, state.isComplete, clearTimerInterval, tick]);

  const pause = useCallback(() => {
    if (!state.isRunning) return;

    clearTimerInterval();
    pausedTimeRef.current = Date.now() - startTimeRef.current;

    setState((prev) => ({ ...prev, isRunning: false, isPaused: true }));
  }, [state.isRunning, clearTimerInterval]);

  const resume = useCallback(() => {
    if (!state.isPaused || state.isComplete) return;
    start();
  }, [state.isPaused, state.isComplete, start]);

  const reset = useCallback(() => {
    clearTimerInterval();
    pausedTimeRef.current = 0;
    startTimeRef.current = 0;

    setState({
      time: direction === 'down' && targetTime ? targetTime : initialTime,
      isRunning: false,
      isPaused: false,
      isComplete: false,
    });
  }, [clearTimerInterval, direction, targetTime, initialTime]);

  useEffect(() => {
    if (autoStart) {
      start();
    }
    return () => clearTimerInterval();
  }, [autoStart, start, clearTimerInterval]);

  const formattedTime = useCallback(() => {
    const minutes = Math.floor(state.time / 60);
    const seconds = state.time % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }, [state.time]);

  return {
    ...state,
    formattedTime: formattedTime(),
    start,
    pause,
    resume,
    reset,
  };
};
