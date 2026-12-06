// @vitest-environment jsdom
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_WORKBENCH_PREFS,
  DELTAMU_WORKBENCH_KEY,
  readWorkbenchPrefs,
  useWorkbenchPrefs,
  writeWorkbenchPrefs,
  type WorkbenchPrefs,
  type WorkbenchStorage,
} from "./workbenchPrefs";

const STATE_KEY = "deltamu_state_v1";

function memoryStorage(initial?: Record<string, string>): WorkbenchStorage & {
  snapshot(): Record<string, string>;
} {
  const map = new Map(Object.entries(initial ?? {}));
  return {
    getItem: (key) => (map.has(key) ? map.get(key)! : null),
    setItem: (key, value) => {
      map.set(key, String(value));
    },
    snapshot: () => Object.fromEntries(map),
  };
}

function Probe() {
  const prefs = useWorkbenchPrefs();
  return createElement(
    "div",
    {
      "data-testid": "prefs",
      "data-hydrated": String(prefs.hydrated),
      "data-open": String(prefs.open),
      "data-paper": prefs.paper,
    },
    createElement("button", { type: "button", onClick: () => prefs.setOpen(true) }, "open"),
    createElement("button", { type: "button", onClick: () => prefs.setPaper("dots") }, "dots"),
    createElement("button", { type: "button", onClick: () => prefs.setPaper("axes") }, "axes"),
    createElement("button", { type: "button", onClick: prefs.toggleOpen }, "toggle"),
  );
}

function installStorage(): Storage {
  const map = new Map<string, string>();
  const fake: Storage = {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index) {
      return [...map.keys()][index] ?? null;
    },
    removeItem(key) {
      map.delete(key);
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
  };
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    enumerable: true,
    get: () => fake,
  });
  return fake;
}

beforeEach(() => {
  installStorage();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("readWorkbenchPrefs / writeWorkbenchPrefs", () => {
  it("returns the closed blank default when storage is missing, empty, or corrupt", () => {
    expect(readWorkbenchPrefs(null)).toEqual(DEFAULT_WORKBENCH_PREFS);

    const empty = memoryStorage();
    expect(readWorkbenchPrefs(empty)).toEqual(DEFAULT_WORKBENCH_PREFS);

    for (const raw of ["{", "null", "[]", "\"nope\"", JSON.stringify({ open: "yes", paper: 1 })]) {
      const store = memoryStorage({ [DELTAMU_WORKBENCH_KEY]: raw });
      expect(readWorkbenchPrefs(store)).toEqual(DEFAULT_WORKBENCH_PREFS);
    }

    const throwing: WorkbenchStorage = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(readWorkbenchPrefs(throwing)).toEqual(DEFAULT_WORKBENCH_PREFS);
    expect(() => writeWorkbenchPrefs({ open: true, paper: "axes" }, throwing)).not.toThrow();
  });

  it("keeps a valid open flag when paper is unrecognized, and round-trips a save", () => {
    const store = memoryStorage({
      [DELTAMU_WORKBENCH_KEY]: JSON.stringify({ open: true, paper: "graph" }),
      [STATE_KEY]: "{\"version\":1}",
    });
    expect(readWorkbenchPrefs(store)).toEqual({ open: true, paper: "blank" });

    const saved: WorkbenchPrefs = { open: true, paper: "dots" };
    writeWorkbenchPrefs(saved, store);
    expect(readWorkbenchPrefs(store)).toEqual(saved);
    expect(store.snapshot()[STATE_KEY]).toBe("{\"version\":1}");
    expect(store.snapshot()[DELTAMU_WORKBENCH_KEY]).toBe(
      JSON.stringify({ open: true, paper: "dots" }),
    );
  });
});

describe("useWorkbenchPrefs", () => {
  it("matches the SSR default before hydration", () => {
    window.localStorage.setItem(DELTAMU_WORKBENCH_KEY, JSON.stringify({ open: true, paper: "dots" }));
    const html = renderToString(createElement(Probe));
    expect(html).toContain('data-hydrated="false"');
    expect(html).toContain('data-open="false"');
    expect(html).toContain('data-paper="blank"');
    expect(window.localStorage.getItem(DELTAMU_WORKBENCH_KEY)).toBe(
      JSON.stringify({ open: true, paper: "dots" }),
    );
  });

  it("hydrates saved choices without writing the default over them", () => {
    window.localStorage.setItem(STATE_KEY, "{\"version\":1}");
    window.localStorage.setItem(DELTAMU_WORKBENCH_KEY, JSON.stringify({ open: true, paper: "axes" }));

    render(createElement(Probe));

    const prefs = screen.getByTestId("prefs");
    expect(prefs.getAttribute("data-hydrated")).toBe("true");
    expect(prefs.getAttribute("data-open")).toBe("true");
    expect(prefs.getAttribute("data-paper")).toBe("axes");
    expect(window.localStorage.getItem(DELTAMU_WORKBENCH_KEY)).toBe(
      JSON.stringify({ open: true, paper: "axes" }),
    );
    expect(window.localStorage.getItem(STATE_KEY)).toBe("{\"version\":1}");

    fireEvent.click(screen.getByRole("button", { name: "dots" }));
    expect(prefs.getAttribute("data-paper")).toBe("dots");
    expect(JSON.parse(window.localStorage.getItem(DELTAMU_WORKBENCH_KEY) ?? "{}")).toEqual({
      open: true,
      paper: "dots",
    });
    expect(window.localStorage.getItem(STATE_KEY)).toBe("{\"version\":1}");
  });

  it("falls back when storage throws and still accepts a later choice", () => {
    vi.spyOn(window.localStorage, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    render(createElement(Probe));
    const prefs = screen.getByTestId("prefs");
    expect(prefs.getAttribute("data-hydrated")).toBe("true");
    expect(prefs.getAttribute("data-open")).toBe("false");
    expect(prefs.getAttribute("data-paper")).toBe("blank");

    vi.spyOn(window.localStorage, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    expect(() => fireEvent.click(screen.getByRole("button", { name: "open" }))).not.toThrow();
    expect(prefs.getAttribute("data-open")).toBe("true");
  });

  it("toggles open and persists only the workbench key", () => {
    window.localStorage.setItem(STATE_KEY, "{\"mastery\":{}}");
    render(createElement(Probe));
    fireEvent.click(screen.getByRole("button", { name: "toggle" }));
    expect(screen.getByTestId("prefs").getAttribute("data-open")).toBe("true");
    expect(JSON.parse(window.localStorage.getItem(DELTAMU_WORKBENCH_KEY) ?? "{}")).toEqual({
      open: true,
      paper: "blank",
    });
    expect(window.localStorage.getItem(STATE_KEY)).toBe("{\"mastery\":{}}");
  });
});
