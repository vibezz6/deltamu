import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { checkMathAnswer } from "./answerCheck";
import { FORCED_PATTERN_NODE, getRegisteredGeneratorIds } from "./generators";
import { buildSympyCorpus, type SympyCorpusRow } from "./sympyCorpus";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "../../..");

function expectUnconstrained(row: SympyCorpusRow) {
  for (const item of row.acceptableAnswers) {
    expect(item.unconstrained, `${row.id} acceptable ${item.value}`).toBe(
      checkMathAnswer(item.value, row.answer),
    );
  }
  for (const item of row.distractors) {
    expect(item.value, row.id).not.toBe(row.answer);
    expect(item.unconstrained, `${row.id} distractor ${item.value}`).toBe(
      checkMathAnswer(item.value, row.answer),
    );
  }
  for (const slip of row.slips) {
    expect(slip.unconstrained, `${row.id} slip ${slip.id}`).toBe(
      checkMathAnswer(slip.answer, row.answer),
    );
  }
}

describe("buildSympyCorpus", () => {
  const rows = buildSympyCorpus([1]);
  const nodeIds = getRegisteredGeneratorIds();

  it("covers all 60 generators and every forced pattern", () => {
    expect(nodeIds).toHaveLength(60);
    expect(new Set(rows.map((row) => row.nodeId))).toEqual(new Set(nodeIds));
    const forced = Object.keys(FORCED_PATTERN_NODE);
    expect(forced).toHaveLength(6);
    const seen = new Set(rows.map((row) => row.patternId));
    for (const patternId of forced) {
      expect(seen.has(patternId), patternId).toBe(true);
    }
  });

  it("keeps four choices and unconstrained grades from checkMathAnswer", () => {
    expect(rows.length).toBeGreaterThan(60 * 4);
    for (const row of rows) {
      expect(row.distractors, row.id).toHaveLength(3);
      expectUnconstrained(row);
    }
  });
});

describe("sympy verifier self-test", () => {
  const python =
    process.env.DELTAMU_SYMPY_PYTHON ?? join(homedir(), ".deltamu-sympy", "bin", "python");

  it.skipIf(!existsSync(python))("passes when the local SymPy interpreter exists", () => {
    const result = spawnSync(python, [join(repoRoot, "scripts", "sympy_verify.py"), "--self-test"], {
      cwd: repoRoot,
      encoding: "utf8",
    });
    expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
  });
});
