import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  beginStroke,
  clearScratchpad,
  createScratchpadState,
  endStroke,
  extendStroke,
  redoScratchpad,
  resetForProblem,
  resolveScratchPalette,
  scratchpadReducer,
  SCRATCH_PALETTE_VARS,
  setScratchInk,
  setScratchPaper,
  setScratchTool,
  undoScratchpad,
  type ScratchPoint,
} from "./scratchpad";

const dot: ScratchPoint = { x: 4, y: 9, pressure: 0.25 };

function drawDot(state = createScratchpadState()) {
  return endStroke(beginStroke(state, dot));
}

describe("scratchpad history", () => {
  it("keeps a single-point tap as a dot stroke", () => {
    const state = drawDot();
    expect(state.draft).toBeNull();
    expect(state.strokes).toHaveLength(1);
    expect(state.strokes[0]?.points).toEqual([dot]);
    expect(state.strokes[0]?.tool).toBe("pen");
    expect(state.strokes[0]?.ink).toBe("ink");
  });

  it("extends only an open draft and commits every point", () => {
    const fresh = createScratchpadState();
    expect(extendStroke(fresh, { x: 1, y: 1 })).toBe(fresh);
    expect(endStroke(fresh)).toBe(fresh);

    let state = beginStroke(fresh, { x: 0, y: 0 });
    state = setScratchTool(state, "eraser");
    state = extendStroke(state, { x: 3, y: 4, pressure: 0.8 });
    state = endStroke(state);

    expect(state.strokes[0]?.tool).toBe("pen");
    expect(state.strokes[0]?.points.map((point) => point.x)).toEqual([0, 3]);
    expect(state.tool).toBe("eraser");
  });

  it("no-ops undo and redo on an empty pad", () => {
    const state = createScratchpadState();
    expect(undoScratchpad(state)).toBe(state);
    expect(redoScratchpad(state)).toBe(state);
  });

  it("makes clear undoable and drops redo when a new stroke is committed", () => {
    let state = drawDot();
    const drawn = state.strokes;
    state = undoScratchpad(state);
    expect(state.strokes).toEqual([]);
    expect(state.redo).toHaveLength(1);

    state = redoScratchpad(state);
    expect(state.strokes).toEqual(drawn);

    state = clearScratchpad(state);
    expect(state.strokes).toEqual([]);
    expect(state.draft).toBeNull();
    expect(state.redo).toEqual([]);
    state = undoScratchpad(state);
    expect(state.strokes).toEqual(drawn);

    state = undoScratchpad(state);
    expect(state.strokes).toEqual([]);
    state = endStroke(beginStroke(state, { x: 8, y: 1 }));
    expect(state.redo).toEqual([]);
    expect(redoScratchpad(state)).toBe(state);
    expect(state.strokes).toHaveLength(1);
  });

  it("clears an in-progress stroke onto the undo stack", () => {
    const state = clearScratchpad(beginStroke(createScratchpadState(), { x: 2, y: 2 }));
    expect(state.strokes).toEqual([]);
    expect(state.draft).toBeNull();
    const restored = undoScratchpad(state);
    expect(restored.strokes[0]?.points).toEqual([{ x: 2, y: 2 }]);
  });

  it("leaves an already empty pad untouched", () => {
    const state = createScratchpadState();
    expect(clearScratchpad(state)).toBe(state);
  });

  it("resets strokes, draft, and history while keeping tool, ink, and paper", () => {
    let state = setScratchPaper(
      setScratchInk(setScratchTool(createScratchpadState(), "eraser"), "ok"),
      "axes",
    );
    expect(resetForProblem(state)).toBe(state);

    state = endStroke(beginStroke(state, dot));
    state = undoScratchpad(state);
    state = beginStroke(state, { x: 1, y: 1 });
    expect(state.draft).not.toBeNull();
    expect(state.redo.length).toBeGreaterThan(0);

    const reset = resetForProblem(state);
    expect(reset.strokes).toEqual([]);
    expect(reset.draft).toBeNull();
    expect(reset.undo).toEqual([]);
    expect(reset.redo).toEqual([]);
    expect(reset.tool).toBe("eraser");
    expect(reset.ink).toBe("ok");
    expect(reset.paper).toBe("axes");
  });

  it("drives the same history through the reducer", () => {
    let state = createScratchpadState();
    state = scratchpadReducer(state, { type: "ink", ink: "accent" });
    state = scratchpadReducer(state, { type: "begin", point: { x: 1, y: 1 } });
    state = scratchpadReducer(state, { type: "extend", point: { x: 2, y: 2 } });
    state = scratchpadReducer(state, { type: "end" });
    state = scratchpadReducer(state, { type: "clear" });
    expect(state.strokes).toEqual([]);
    state = scratchpadReducer(state, { type: "undo" });
    expect(state.strokes).toHaveLength(1);
    expect(state.strokes[0]?.ink).toBe("accent");
    expect(state.strokes[0]?.points).toHaveLength(2);
    state = scratchpadReducer(state, { type: "resetForProblem" });
    expect(state.strokes).toEqual([]);
    expect(state.ink).toBe("accent");
  });
});

describe("resolveScratchPalette", () => {
  it("reads each lamplight variable and keeps empty values empty", () => {
    const seen: string[] = [];
    const empty = resolveScratchPalette((name) => {
      seen.push(name);
      return name === "--ink" ? "  lamp-ink  " : "   ";
    });
    expect(seen).toEqual([...SCRATCH_PALETTE_VARS]);
    expect(empty).toEqual({
      ink: "lamp-ink",
      accent: "",
      ok: "",
      surface: "",
      hairline: "",
      muted: "",
    });
    expect(JSON.stringify(empty)).not.toMatch(/#[0-9a-fA-F]{3,8}/);
  });

  it("does not bake hex colors or eval into the scratchpad model", () => {
    const source = readFileSync(fileURLToPath(new URL("./scratchpad.ts", import.meta.url)), "utf8");
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}/);
    expect(source).not.toMatch(/\beval\s*\(/);
    expect(source).not.toMatch(/\bnew Function\b/);
    expect(source).not.toMatch(/\bFunction\s*\(/);
  });
});
