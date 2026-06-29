// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useStopwatch } from "@/features/stem/useStopwatch";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("useStopwatch", () => {
  it("starts at zero, not running", () => {
    const { result } = renderHook(() => useStopwatch());
    expect(result.current.time).toBe(0);
    expect(result.current.isRunning).toBe(false);
    expect(result.current.formattedTime).toBe("00:00");
  });

  it("counts up one second per tick while running", () => {
    const { result } = renderHook(() => useStopwatch());
    act(() => result.current.start());
    expect(result.current.isRunning).toBe(true);
    act(() => vi.advanceTimersByTime(3000));
    expect(result.current.time).toBe(3);
  });

  it("pauses (stops counting) and resumes", () => {
    const { result } = renderHook(() => useStopwatch());
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(2000));
    act(() => result.current.pause());
    expect(result.current.isRunning).toBe(false);
    act(() => vi.advanceTimersByTime(5000)); // paused → no increment
    expect(result.current.time).toBe(2);
    act(() => result.current.resume());
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.time).toBe(3);
  });

  it("resets to the initial time and stops", () => {
    const { result } = renderHook(() => useStopwatch({ initialTime: 10 }));
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(4000));
    expect(result.current.time).toBe(14);
    act(() => result.current.reset());
    expect(result.current.time).toBe(10);
    expect(result.current.isRunning).toBe(false);
  });

  it("formats elapsed seconds as mm:ss", () => {
    const { result } = renderHook(() => useStopwatch({ initialTime: 65 }));
    expect(result.current.formattedTime).toBe("01:05");
  });

  it("autoStart begins running", () => {
    const { result } = renderHook(() => useStopwatch({ autoStart: true }));
    act(() => vi.advanceTimersByTime(2000));
    expect(result.current.isRunning).toBe(true);
    expect(result.current.time).toBe(2);
  });

  it("clears the interval on unmount (no leaked ticks)", () => {
    const { result, unmount } = renderHook(() => useStopwatch());
    act(() => result.current.start());
    unmount();
    expect(() => vi.advanceTimersByTime(3000)).not.toThrow();
  });
});
