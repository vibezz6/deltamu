import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { rehydrateProgress, rehydratePrefs, rehydrateBookmarks, rehydrateFocus, notifyDataUpdated } = vi.hoisted(() => ({
  rehydrateProgress: vi.fn(async () => undefined),
  rehydratePrefs: vi.fn(async () => undefined),
  rehydrateBookmarks: vi.fn(async () => undefined),
  rehydrateFocus: vi.fn(async () => undefined),
  notifyDataUpdated: vi.fn(),
}));

vi.mock("@/stores/progress", () => ({
  useProgress: { persist: { rehydrate: rehydrateProgress } },
}));

vi.mock("@/stores/preferences", () => ({
  usePreferences: { persist: { rehydrate: rehydratePrefs } },
}));

vi.mock("@/stores/bookmarks", () => ({
  useBookmarks: { persist: { rehydrate: rehydrateBookmarks } },
}));

vi.mock("@/stores/focusSession", () => ({
  useFocusSession: { persist: { rehydrate: rehydrateFocus } },
}));

vi.mock("@/stores/achievements", () => ({
  invalidateAchievementsCache: vi.fn(),
}));

vi.mock("@/lib/dataSync", () => ({
  notifyDataUpdated,
}));

vi.mock("@/lib/crossTabRehydrate", () => ({
  notifyCrossTabDomainRefresh: vi.fn(),
}));

import {
  _resetCrossTabSyncForTests,
  broadcastStorageChange,
  initCrossTabSync,
} from "@/lib/crossTabSync";
import { notifyCrossTabDomainRefresh } from "@/lib/crossTabRehydrate";

function mockStorage(seed: Record<string, string> = {}): Storage {
  const map = new Map<string, string>(Object.entries(seed));
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k) => map.get(k) ?? null,
    key: (i) => [...map.keys()][i] ?? null,
    removeItem: (k) => map.delete(k),
    setItem: (k, v) => map.set(k, v),
  } as Storage;
}

describe("crossTabSync", () => {
  const listeners = new Map<string, Set<EventListener>>();

  beforeEach(() => {
    listeners.clear();
    vi.stubGlobal("localStorage", mockStorage());
    class FakeStorageEvent extends Event {
      key: string | null;
      constructor(type: string, init?: { key?: string | null; newValue?: string | null }) {
        super(type);
        this.key = init?.key ?? null;
      }
    }
    vi.stubGlobal("StorageEvent", FakeStorageEvent);
    vi.stubGlobal("window", {
      addEventListener: (type: string, listener: EventListener) => {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type)!.add(listener);
      },
      removeEventListener: (type: string, listener: EventListener) => {
        listeners.get(type)?.delete(listener);
      },
      dispatchEvent: (event: Event) => {
        listeners.get(event.type)?.forEach((fn) => fn(event));
        return true;
      },
    });
    vi.useFakeTimers();
    rehydrateProgress.mockClear();
    rehydratePrefs.mockClear();
    rehydrateBookmarks.mockClear();
    rehydrateFocus.mockClear();
    notifyDataUpdated.mockClear();
    vi.mocked(notifyCrossTabDomainRefresh).mockClear();
    _resetCrossTabSyncForTests();
  });

  afterEach(() => {
    _resetCrossTabSyncForTests();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  function dispatchStorage(key: string | null): void {
    window.dispatchEvent(new StorageEvent("storage", { key }));
  }

  it("debounces rehydrate by 120ms on storage events", async () => {
    initCrossTabSync();
    dispatchStorage("learnv2_progress");
    dispatchStorage("learnv2_preferences");

    expect(rehydrateProgress).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(119);
    expect(rehydrateProgress).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    expect(rehydrateProgress).toHaveBeenCalledTimes(1);
    expect(rehydratePrefs).toHaveBeenCalledTimes(1);
    expect(rehydrateBookmarks).toHaveBeenCalledTimes(1);
    expect(rehydrateFocus).toHaveBeenCalledTimes(1);
    expect(notifyCrossTabDomainRefresh).toHaveBeenCalledWith(
      expect.arrayContaining(["learnv2_progress", "learnv2_preferences"]),
    );
  });

  it("ignores storage events for non-learn keys", async () => {
    initCrossTabSync();
    dispatchStorage("unrelated_key");
    dispatchStorage(null);

    await vi.advanceTimersByTimeAsync(120);
    expect(rehydrateProgress).not.toHaveBeenCalled();
  });

  it("initCrossTabSync is idempotent", () => {
    const addSpy = vi.spyOn(window, "addEventListener");
    initCrossTabSync();
    initCrossTabSync();

    const storageCalls = addSpy.mock.calls.filter(([type]) => type === "storage");
    const focusCalls = addSpy.mock.calls.filter(([type]) => type === "focus");
    expect(storageCalls).toHaveLength(1);
    expect(focusCalls).toHaveLength(1);
    addSpy.mockRestore();
  });

  it("focus rehydrates zustand and notifies data updated when no keys pending", async () => {
    initCrossTabSync();
    window.dispatchEvent(new Event("focus"));

    await vi.advanceTimersByTimeAsync(120);
    expect(rehydrateProgress).toHaveBeenCalledTimes(1);
    expect(notifyCrossTabDomainRefresh).not.toHaveBeenCalled();
    expect(notifyDataUpdated).toHaveBeenCalledTimes(1);
  });

  it("broadcastStorageChange schedules rehydrate for learn keys", async () => {
    initCrossTabSync();
    broadcastStorageChange("learnv2_progress");

    await vi.advanceTimersByTimeAsync(120);
    expect(rehydrateProgress).toHaveBeenCalledTimes(1);
  });
});
