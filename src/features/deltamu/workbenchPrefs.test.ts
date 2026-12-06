// @vitest-environment jsdom
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_WORKBENCH_PREFS,
  DELTAMU_WORKBENCH_KEY,
  readWorkbenchPrefs,
  resolveWorkbenchTab,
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
      "data-tab": prefs.tab,
    },
    createElement("button", { type: "button", onClick: () => prefs.setOpen(true) }, "open"),
    createElement("button", { type: "button", onClick: () => prefs.setPaper("dots") }, "dots"),
    createElement("button", { type: "button", onClick: () => prefs.setPaper("axes") }, "axes"),
    createElement("button", { type: "button", onClick: () => prefs.setTab("steps") }, "steps"),
    createElement("button", { type: "button", onClick: () => prefs.setTab("tools") }, "tools"),
    createElement("button", { type: "button", onClick: () => prefs.setTab("reference") }, "reference"),
    createElement("button", { type: "button", onClick: () => prefs.setTab("draw") }, "draw"),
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
    expect(() => writeWorkbenchPrefs({ open: true, paper: "axes", tab: "draw" }, throwing)).not.toThrow();
  });

  it("keeps a valid open flag when paper is unrecognized, and round-trips a save", () => {
    const store = memoryStorage({
      [DELTAMU_WORKBENCH_KEY]: JSON.stringify({ open: true, paper: "graph" }),
      [STATE_KEY]: "{\"version\":1}",
    });
    expect(readWorkbenchPrefs(store)).toEqual({ open: true, paper: "blank", tab: "draw" });

    const saved: WorkbenchPrefs = { open: true, paper: "dots", tab: "draw" };
    writeWorkbenchPrefs(saved, store);
    expect(readWorkbenchPrefs(store)).toEqual(saved);
    expect(store.snapshot()[STATE_KEY]).toBe("{\"version\":1}");
    expect(store.snapshot()[DELTAMU_WORKBENCH_KEY]).toBe(
      JSON.stringify({ open: true, paper: "dots" }),
    );
  });

  it("stores steps and omits the draw tab so the Draw JSON shape stays put", () => {
    const store = memoryStorage({ [STATE_KEY]: "{\"version\":1}" });
    writeWorkbenchPrefs({ open: true, paper: "dots", tab: "steps" }, store);
    expect(store.snapshot()[DELTAMU_WORKBENCH_KEY]).toBe(
      JSON.stringify({ open: true, paper: "dots", tab: "steps" }),
    );
    expect(readWorkbenchPrefs(store)).toEqual({ open: true, paper: "dots", tab: "steps" });

    writeWorkbenchPrefs({ open: true, paper: "dots", tab: "draw" }, store);
    expect(store.snapshot()[DELTAMU_WORKBENCH_KEY]).toBe(
      JSON.stringify({ open: true, paper: "dots" }),
    );
    expect(readWorkbenchPrefs(store)).toEqual({ open: true, paper: "dots", tab: "draw" });
    expect(store.snapshot()[STATE_KEY]).toBe("{\"version\":1}");

    const unknown = memoryStorage({
      [DELTAMU_WORKBENCH_KEY]: JSON.stringify({ open: true, paper: "axes", tab: "sketch" }),
    });
    expect(readWorkbenchPrefs(unknown)).toEqual({ open: true, paper: "axes", tab: "draw" });
  });

  it("round-trips the tools tab and keeps it when reference is unavailable", () => {
    const store = memoryStorage({ [STATE_KEY]: "{\"version\":1}" });
    writeWorkbenchPrefs({ open: true, paper: "dots", tab: "tools" }, store);
    expect(store.snapshot()[DELTAMU_WORKBENCH_KEY]).toBe(
      JSON.stringify({ open: true, paper: "dots", tab: "tools" }),
    );
    expect(readWorkbenchPrefs(store)).toEqual({ open: true, paper: "dots", tab: "tools" });
    expect(store.snapshot()[STATE_KEY]).toBe("{\"version\":1}");

    writeWorkbenchPrefs({ open: true, paper: "dots", tab: "draw" }, store);
    expect(store.snapshot()[DELTAMU_WORKBENCH_KEY]).toBe(
      JSON.stringify({ open: true, paper: "dots" }),
    );
    expect(readWorkbenchPrefs(store)).toEqual({ open: true, paper: "dots", tab: "draw" });

    expect(resolveWorkbenchTab("tools", false)).toBe("tools");
    expect(resolveWorkbenchTab("tools", true)).toBe("tools");
  });

  it("round-trips reference and resolves it to draw only when reference is unavailable", () => {
    const store = memoryStorage({ [STATE_KEY]: "{\"version\":1}" });
    writeWorkbenchPrefs({ open: true, paper: "dots", tab: "reference" }, store);
    expect(store.snapshot()[DELTAMU_WORKBENCH_KEY]).toBe(
      JSON.stringify({ open: true, paper: "dots", tab: "reference" }),
    );
    expect(readWorkbenchPrefs(store)).toEqual({ open: true, paper: "dots", tab: "reference" });
    expect(store.snapshot()[STATE_KEY]).toBe("{\"version\":1}");

    writeWorkbenchPrefs({ open: true, paper: "dots", tab: "draw" }, store);
    expect(store.snapshot()[DELTAMU_WORKBENCH_KEY]).toBe(
      JSON.stringify({ open: true, paper: "dots" }),
    );
    expect(readWorkbenchPrefs(store)).toEqual({ open: true, paper: "dots", tab: "draw" });

    expect(resolveWorkbenchTab("reference", false)).toBe("draw");
    expect(resolveWorkbenchTab("reference", true)).toBe("reference");
    expect(resolveWorkbenchTab("steps", false)).toBe("steps");
    expect(resolveWorkbenchTab("tools", false)).toBe("tools");
    expect(resolveWorkbenchTab("draw", false)).toBe("draw");
  });
});

describe("useWorkbenchPrefs", () => {
  it("matches the SSR default before hydration", () => {
    window.localStorage.setItem(DELTAMU_WORKBENCH_KEY, JSON.stringify({ open: true, paper: "dots" }));
    const html = renderToString(createElement(Probe));
    expect(html).toContain('data-hydrated="false"');
    expect(html).toContain('data-open="false"');
    expect(html).toContain('data-paper="blank"');
    expect(html).toContain('data-tab="draw"');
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
    expect(prefs.getAttribute("data-tab")).toBe("draw");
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

  it("persists the steps tab and drops it again on Draw", () => {
    window.localStorage.setItem(STATE_KEY, "{\"version\":1}");
    render(createElement(Probe));
    fireEvent.click(screen.getByRole("button", { name: "steps" }));
    expect(screen.getByTestId("prefs").getAttribute("data-tab")).toBe("steps");
    expect(JSON.parse(window.localStorage.getItem(DELTAMU_WORKBENCH_KEY) ?? "{}")).toEqual({
      open: false,
      paper: "blank",
      tab: "steps",
    });
    expect(window.localStorage.getItem(STATE_KEY)).toBe("{\"version\":1}");

    fireEvent.click(screen.getByRole("button", { name: "draw" }));
    expect(screen.getByTestId("prefs").getAttribute("data-tab")).toBe("draw");
    expect(JSON.parse(window.localStorage.getItem(DELTAMU_WORKBENCH_KEY) ?? "{}")).toEqual({
      open: false,
      paper: "blank",
    });
    expect(window.localStorage.getItem(STATE_KEY)).toBe("{\"version\":1}");
  });

  it("persists the reference tab and drops it again on Draw", () => {
    window.localStorage.setItem(STATE_KEY, "{\"version\":1}");
    render(createElement(Probe));
    fireEvent.click(screen.getByRole("button", { name: "reference" }));
    expect(screen.getByTestId("prefs").getAttribute("data-tab")).toBe("reference");
    expect(JSON.parse(window.localStorage.getItem(DELTAMU_WORKBENCH_KEY) ?? "{}")).toEqual({
      open: false,
      paper: "blank",
      tab: "reference",
    });
    expect(window.localStorage.getItem(STATE_KEY)).toBe("{\"version\":1}");

    fireEvent.click(screen.getByRole("button", { name: "draw" }));
    expect(screen.getByTestId("prefs").getAttribute("data-tab")).toBe("draw");
    expect(JSON.parse(window.localStorage.getItem(DELTAMU_WORKBENCH_KEY) ?? "{}")).toEqual({
      open: false,
      paper: "blank",
    });
    expect(window.localStorage.getItem(STATE_KEY)).toBe("{\"version\":1}");
  });

  it("persists the tools tab and drops it again on Draw", () => {
    window.localStorage.setItem(STATE_KEY, "{\"version\":1}");
    render(createElement(Probe));
    fireEvent.click(screen.getByRole("button", { name: "tools" }));
    expect(screen.getByTestId("prefs").getAttribute("data-tab")).toBe("tools");
    expect(JSON.parse(window.localStorage.getItem(DELTAMU_WORKBENCH_KEY) ?? "{}")).toEqual({
      open: false,
      paper: "blank",
      tab: "tools",
    });
    expect(window.localStorage.getItem(STATE_KEY)).toBe("{\"version\":1}");

    fireEvent.click(screen.getByRole("button", { name: "draw" }));
    expect(screen.getByTestId("prefs").getAttribute("data-tab")).toBe("draw");
    expect(JSON.parse(window.localStorage.getItem(DELTAMU_WORKBENCH_KEY) ?? "{}")).toEqual({
      open: false,
      paper: "blank",
    });
    expect(window.localStorage.getItem(STATE_KEY)).toBe("{\"version\":1}");
  });
});
