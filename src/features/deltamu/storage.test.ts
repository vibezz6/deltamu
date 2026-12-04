import { describe, expect, it } from "vitest";
import { createInitialState, recordAttempt } from "./mastery";
import {
  exportDeltaMuBackupJson,
  mergeDeltaMuStates,
  parseDeltaMuBackupJson,
} from "./storage";

describe("DeltaMu Storage & Backup", () => {
  it("exports and parses a backup round-trip cleanly", () => {
    let state = createInitialState(1000);
    state = recordAttempt(state, "place-value", {
      correct: true,
      responseMs: 8000,
      kind: "lesson",
      now: 2000,
    }).state;

    const json = exportDeltaMuBackupJson(state);
    const parsed = parseDeltaMuBackupJson(JSON.parse(json));
    expect(parsed).not.toBeNull();
    expect(parsed?.mastery["place-value"]?.masteryScore).toBe(25);
    expect(parsed?.events).toHaveLength(1);
  });

  it("rejects invalid or non-DeltaMu backup payloads", () => {
    expect(parseDeltaMuBackupJson(null)).toBeNull();
    expect(parseDeltaMuBackupJson({ version: 2, mastery: {} })).toBeNull();
    expect(parseDeltaMuBackupJson({ version: 1, mastery: { bad: { foo: 1 } } })).toBeNull();
  });

  it("merges local and remote states keeping newest node updates and unioning events", () => {
    const local = recordAttempt(createInitialState(1000), "place-value", {
      correct: true,
      responseMs: 8000,
      kind: "lesson",
      now: 2000,
    }).state;
    const remote = recordAttempt(createInitialState(1000), "integers-negatives", {
      correct: true,
      responseMs: 9000,
      kind: "lesson",
      now: 3000,
    }).state;

    const merged = mergeDeltaMuStates(local, remote);
    expect(merged.mastery["place-value"]).toBeDefined();
    expect(merged.mastery["integers-negatives"]).toBeDefined();
    expect(merged.events).toHaveLength(2);
  });
});
