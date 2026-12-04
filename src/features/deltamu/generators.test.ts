import { describe, expect, it } from "vitest";
import { checkMathAnswer } from "./answerCheck";
import {
  generateProblem,
  generateProblemBatch,
  getRegisteredGeneratorIds,
} from "./generators";
import { KNOWLEDGE_GRAPH } from "./graph";

describe("DeltaMu Dynamic Problem Generators", () => {
  it("registers a working generator for every single node in the 32-node graph", () => {
    const registered = new Set(getRegisteredGeneratorIds());
    for (const node of KNOWLEDGE_GRAPH) {
      expect(registered.has(node.id)).toBe(true);
      const p = generateProblem(node.id, 12345);
      expect(p.prompt.length).toBeGreaterThan(5);
      expect(p.choices).toHaveLength(4);
      expect(new Set(p.choices).size).toBe(4);
      expect(p.choices).toContain(p.answer);
      expect(p.steps.length).toBeGreaterThanOrEqual(2);
      expect(checkMathAnswer(p.answer, p.answer, p.acceptableAnswers)).toBe(true);
    }
  });

  it("produces distinct problems across a batch", () => {
    const batch = generateProblemBatch("two-step-equations", 5, 42);
    expect(batch).toHaveLength(5);
    const prompts = new Set(batch.map((p) => p.prompt));
    expect(prompts.size).toBe(5);
  });

  it("never puts equivalent decimal-fraction distractors in fraction-meaning", () => {
    const batch = generateProblemBatch("fraction-meaning", 10, 99);
    for (const p of batch) {
      for (const ch of p.choices) {
        expect(ch).not.toContain(".");
      }
    }
  });

  it("fuzz-checks 25 seeds across all 32 nodes for clean choices and self-grading", () => {
    for (const node of KNOWLEDGE_GRAPH) {
      for (let s = 1; s <= 25; s++) {
        const p = generateProblem(node.id, s * 1013 + node.id.length * 37);
        expect(p.choices).toHaveLength(4);
        expect(new Set(p.choices).size).toBe(4);
        expect(p.choices).toContain(p.answer);
        expect(
          checkMathAnswer(p.answer, p.answer, p.acceptableAnswers, p.formatConstraint),
        ).toBe(true);
        for (const ch of p.choices) {
          expect(ch).not.toMatch(/\(\d+\)$/);
          expect(ch).not.toMatch(/\+\s*0(?:\b|$)/);
          expect(ch).not.toContain(".5/");
        }
      }
    }
  });
});
