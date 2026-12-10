// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { KNOWLEDGE_GRAPH } from "./graph";
import { generateProblem } from "./generators";
import { LESSON_TRANSFER_PATTERNS } from "./lessonTransfer";
import { formatChoiceToMath } from "./MathFormat";
import { QuickCheck } from "./QuickCheck";
import { drillProblemSeed, gradeQuickCheck, quickCheckSeed } from "./quickCheckSeeds";

function learnProblem(nodeId: string) {
  return generateProblem(nodeId, quickCheckSeed(nodeId), 1, LESSON_TRANSFER_PATTERNS[nodeId]?.learn);
}

const STATE_KEY = "deltamu_state_v1";

function installStorage(): void {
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
}

beforeEach(() => {
  installStorage();
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe("quick check seeds", () => {
  it("stays clear of every fresh drill seed", () => {
    expect(KNOWLEDGE_GRAPH).toHaveLength(63);
    for (const node of KNOWLEDGE_GRAPH) {
      const seed = quickCheckSeed(node.id);
      expect(Number.isInteger(seed), node.id).toBe(true);
      expect(seed, node.id).toBeGreaterThanOrEqual(200_000);
      expect(quickCheckSeed(node.id), node.id).toBe(seed);
      const widest = drillProblemSeed(100_000, node.id, 0);
      expect(widest, node.id).toBeLessThan(110_000);
      expect(seed, node.id).toBeGreaterThan(widest);
      for (let seedBase = 1; seedBase <= 100_000; seedBase += 1) {
        if (seed === drillProblemSeed(seedBase, node.id, 0)) {
          throw new Error(`${node.id} collides at seedBase ${seedBase}`);
        }
      }
    }
  });

  it("keeps every quick-check seed at or above 200,000 and pins the learn pattern", () => {
    expect(quickCheckSeed("place-value")).toBeGreaterThanOrEqual(200_000);
    const problem = learnProblem("place-value");
    expect(problem.patternId).toBe("place-value-hundreds");
    expect(problem.difficulty).toBe(1);
    render(<QuickCheck nodeId="place-value" />);
    const region = screen.getByRole("region", { name: "Quick check" });
    expect(region.textContent).toMatch(/value of the digit/i);
    expect(region.textContent).not.toMatch(/expanded form/i);
  });

  it("grades an empty, wrong, and matching answer", () => {
    const problem = generateProblem("fraction-meaning", quickCheckSeed("fraction-meaning"));
    expect(gradeQuickCheck("   ", problem)).toBe("empty");
    expect(gradeQuickCheck("nope", problem)).toBe("incorrect");
    expect(gradeQuickCheck(problem.answer, problem)).toBe("correct");
  });
});

describe("QuickCheck", () => {
  const saved = JSON.stringify({
    version: 1,
    dailyGoalXp: 40,
    diagnosticCompletedAt: null,
    mastery: { "fraction-meaning": { masteryScore: 12 } },
    events: [{ id: "kept" }],
    mistakeHistory: [{ patternId: "kept", count: 1 }],
    updatedAt: 1,
  });

  function renderCheck() {
    window.localStorage.setItem(STATE_KEY, saved);
    const problem = learnProblem("fraction-meaning");
    render(<QuickCheck nodeId="fraction-meaning" />);
    return problem;
  }

  it("shows the worked answer after a miss and leaves stored mastery alone", () => {
    const problem = renderCheck();
    expect(window.localStorage.getItem(STATE_KEY)).toBe(saved);
    expect(screen.getByRole("button", { name: "Check" })).toHaveProperty("disabled", true);

    fireEvent.change(screen.getByRole("textbox", { name: "Quick check answer" }), {
      target: { value: "0" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Check" }));

    expect(screen.getByText("Not quite — see why")).toBeTruthy();
    const region = screen.getByRole("region", { name: "Quick check" });
    const latex = formatChoiceToMath(problem.answer).replace(/^\$/, "").replace(/\$$/, "");
    const notes = Array.from(region.querySelectorAll("annotation"))
      .map((node) => node.textContent ?? "")
      .join(" ");
    expect(notes).toContain(latex);
    expect(region.querySelectorAll("li")).toHaveLength(problem.steps.length);
    expect(screen.queryByText("Spot on — ready for mastery practice")).toBeNull();
    expect(window.localStorage.getItem(STATE_KEY)).toBe(saved);
  });

  it("confirms a right answer without writing deltamu_state_v1", () => {
    const problem = renderCheck();
    fireEvent.change(screen.getByRole("textbox", { name: "Quick check answer" }), {
      target: { value: problem.answer },
    });
    fireEvent.click(screen.getByRole("button", { name: "Check" }));

    expect(screen.getByText("Spot on — ready for mastery practice")).toBeTruthy();
    expect(screen.queryByText("Not quite — see why")).toBeNull();
    expect(window.localStorage.getItem(STATE_KEY)).toBe(saved);
  });
});
