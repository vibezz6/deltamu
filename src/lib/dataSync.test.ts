import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addMistake } from "@/lib/satMistakeLog";
import {
  DATA_UPDATED_EVENT,
  notifyDataUpdated,
  wireDataSyncEvents,
} from "@/lib/dataSync";

function mockLocalStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k) => map.get(k) ?? null,
    key: (i) => [...map.keys()][i] ?? null,
    removeItem: (k) => map.delete(k),
    setItem: (k, v) => map.set(k, v),
  };
}

describe("dataSync", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", mockLocalStorage());
    vi.stubGlobal("window", {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("bridges SAT mistake log writes to DATA_UPDATED", async () => {
    const listeners = new Map<string, Set<() => void>>();
    vi.stubGlobal("window", {
      addEventListener: (type: string, handler: () => void) => {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type)!.add(handler);
      },
      removeEventListener: (type: string, handler: () => void) => {
        listeners.get(type)?.delete(handler);
      },
      dispatchEvent: (event: Event) => {
        listeners.get(event.type)?.forEach((handler) => handler());
        return true;
      },
    });

    wireDataSyncEvents();
    const handler = vi.fn();
    window.addEventListener(DATA_UPDATED_EVENT, handler);

    addMistake({
      section: "math",
      category: "Linear equations",
      note: "Sign error",
      date: "2026-05-24",
    });

    await vi.waitFor(() => expect(handler).toHaveBeenCalled());
  });

  it("coalesces notifyDataUpdated within one microtask", async () => {
    const listeners = new Map<string, Set<() => void>>();
    vi.stubGlobal("window", {
      addEventListener: (type: string, handler: () => void) => {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type)!.add(handler);
      },
      removeEventListener: (type: string, handler: () => void) => {
        listeners.get(type)?.delete(handler);
      },
      dispatchEvent: (event: Event) => {
        listeners.get(event.type)?.forEach((handler) => handler());
        return true;
      },
    });

    const handler = vi.fn();
    window.addEventListener(DATA_UPDATED_EVENT, handler);
    notifyDataUpdated();
    notifyDataUpdated();
    await Promise.resolve();
    expect(handler).toHaveBeenCalledTimes(1);
  });
});
