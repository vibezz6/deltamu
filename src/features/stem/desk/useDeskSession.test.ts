// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { getSampleLessonBySlug, practicePrompt } from "@/features/stem/sampleLessons";
import type { CursorStore } from "@/features/stem/desk/cursor";
import { useDeskSession } from "@/features/stem/desk/useDeskSession";

afterEach(cleanup);

const integers = getSampleLessonBySlug("integers-absolute-value")!;

function memoryStore(): CursorStore {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

describe("useDeskSession", () => {
  it("starts on the first teach beat", () => {
    const { result } = renderHook(() =>
      useDeskSession({ lesson: integers, store: memoryStore() }),
    );
    expect(result.current.index).toBe(0);
    expect(result.current.item?.kind).toBe("teach");
    expect(result.current.closed).toBe(false);
    expect(result.current.canFinish).toBe(false);
  });

  it("advances a teach item without a gate", () => {
    const { result } = renderHook(() =>
      useDeskSession({ lesson: integers, store: memoryStore() }),
    );
    act(() => result.current.next());
    expect(result.current.index).toBe(1);
    expect(result.current.item?.kind).toBe("worked");
  });

  it("lets a worked example advance while the solution is already in view", () => {
    const { result } = renderHook(() =>
      useDeskSession({ lesson: integers, store: memoryStore() }),
    );
    act(() => result.current.next());
    expect(result.current.item?.kind).toBe("worked");
    expect(result.current.canAdvance).toBe(true);
    act(() => result.current.next());
    expect(result.current.index).toBe(2);
    expect(result.current.item?.kind).toBe("attempt");
  });

  it("locks an attempt verdict and ignores a second click", () => {
    const { result } = renderHook(() =>
      useDeskSession({ lesson: integers, store: memoryStore() }),
    );
    const tryIdx = result.current.queue.findIndex(
      (item) => item.kind === "attempt" && item.source === "try",
    );
    act(() => {
      result.current.jumpTo(tryIdx);
      result.current.markAttempt("miss");
      result.current.markAttempt("ok");
    });
    expect(result.current.verdict).toBe("miss");
    expect(result.current.revealed).toBe(true);
  });

  it("queues a missed attempt as a rep before the first check", () => {
    const { result } = renderHook(() =>
      useDeskSession({ lesson: integers, store: memoryStore() }),
    );
    const tryIdx = result.current.queue.findIndex(
      (item) => item.kind === "attempt" && item.source === "try",
    );
    const checksBefore = result.current.queue.filter((item) => item.kind === "check").length;
    act(() => {
      result.current.jumpTo(tryIdx);
      result.current.markAttempt("miss");
    });
    const checkIdx = result.current.queue.findIndex((item) => item.kind === "check");
    const before = result.current.queue[checkIdx - 1];
    expect(before.kind).toBe("attempt");
    if (before.kind !== "attempt") throw new Error("expected attempt");
    expect(before.source).toBe("rep");
    expect(practicePrompt(before.item)).toBe(practicePrompt(integers.tryIt[0]));
    expect(result.current.queue.filter((item) => item.kind === "check")).toHaveLength(checksBefore);
  });

  it("finishes from the close screen without a jot", () => {
    const completions: number[] = [];
    const { result } = renderHook(() =>
      useDeskSession({
        lesson: integers,
        store: memoryStore(),
        onComplete: () => completions.push(1),
      }),
    );
    act(() => result.current.jumpTo(result.current.queue.length - 1));
    act(() => {
      result.current.selectOption(1);
      result.current.checkMc();
      result.current.next();
    });
    expect(result.current.closed).toBe(true);
    expect(result.current.canFinish).toBe(true);
    act(() => result.current.finish());
    expect(completions).toEqual([1]);
  });

  it("maps check answers onto proveItIndex for persistence", () => {
    const { result } = renderHook(() =>
      useDeskSession({ lesson: integers, store: memoryStore() }),
    );
    const firstCheck = result.current.queue.findIndex((item) => item.kind === "check");
    act(() => {
      result.current.jumpTo(firstCheck);
      result.current.selectOption(1);
      result.current.checkMc();
    });
    const completion = result.current.buildCompletion();
    expect(completion.attempts[0]?.proveItIndex).toBe(0);
    expect(completion.attempts[0]?.isCorrect).toBe(true);
  });

  it("hydrates from a server cursor when local storage is empty", () => {
    const { result } = renderHook(() =>
      useDeskSession({
        lesson: integers,
        store: memoryStore(),
        initialCursor: {
          v: 1,
          slug: integers.slug,
          index: 3,
          closed: false,
          revealed: {},
          selected: {},
          verdicts: {},
          extraReps: [],
        },
      }),
    );
    expect(result.current.index).toBe(3);
  });

  it("restores the item index from the cursor store", () => {
    const store = memoryStore();
    const first = renderHook(() => useDeskSession({ lesson: integers, store }));
    act(() => first.result.current.next());
    act(() => {
      first.result.current.revealWorked();
      first.result.current.next();
    });
    first.unmount();

    const second = renderHook(() => useDeskSession({ lesson: integers, store }));
    expect(second.result.current.index).toBe(2);
  });
});
