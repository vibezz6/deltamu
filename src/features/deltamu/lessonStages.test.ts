import { describe, expect, it } from "vitest";
import {
  activeKnowledgePoint,
  interludeOnAdvance,
  knowledgePointForMastery,
  STAGE_STRIP_LABELS,
  type SeenInterludes,
} from "./lessonStages";

const unseen: SeenInterludes = { point2: false, point3: false };

describe("knowledge points", () => {
  it("labels the three lesson stages", () => {
    expect(STAGE_STRIP_LABELS).toEqual(["Point 1", "Point 2", "Point 3"]);
  });

  it("maps mastery onto the same bands as the difficulty ramp", () => {
    expect(knowledgePointForMastery(0)).toBe(1);
    expect(knowledgePointForMastery(34)).toBe(1);
    expect(knowledgePointForMastery(34.9)).toBe(1);
    expect(knowledgePointForMastery(35)).toBe(2);
    expect(knowledgePointForMastery(74)).toBe(2);
    expect(knowledgePointForMastery(74.9)).toBe(2);
    expect(knowledgePointForMastery(75)).toBe(3);
    expect(knowledgePointForMastery(99)).toBe(3);
    expect(knowledgePointForMastery(100)).toBe(3);
  });

  it("picks the visible point from the phase", () => {
    expect(
      activeKnowledgePoint({ phase: "learn", masteryScore: 90, interludeStage: 3 }),
    ).toBe(1);
    expect(
      activeKnowledgePoint({ phase: "interlude", masteryScore: 10, interludeStage: 2 }),
    ).toBe(2);
    expect(
      activeKnowledgePoint({ phase: "interlude", masteryScore: 90, interludeStage: 3 }),
    ).toBe(3);
    expect(activeKnowledgePoint({ phase: "interlude", masteryScore: 90 })).toBe(2);
    expect(activeKnowledgePoint({ phase: "drill", masteryScore: 0 })).toBe(1);
    expect(activeKnowledgePoint({ phase: "drill", masteryScore: 35 })).toBe(2);
    expect(activeKnowledgePoint({ phase: "drill", masteryScore: 74 })).toBe(2);
    expect(activeKnowledgePoint({ phase: "drill", masteryScore: 75 })).toBe(3);
    expect(activeKnowledgePoint({ phase: "drill", masteryScore: 100 })).toBe(3);
  });
});

describe("interludeOnAdvance", () => {
  it("finishes when the goal is already reached, without marking a new interlude", () => {
    const seen = { point2: false, point3: false };
    expect(
      interludeOnAdvance({
        mode: "lesson",
        goalReached: true,
        scoreBefore: 90,
        scoreAfter: 100,
        seen,
      }),
    ).toEqual({ kind: "complete", seen });
    expect(
      interludeOnAdvance({
        mode: "lesson",
        goalReached: true,
        scoreBefore: 74,
        scoreAfter: 100,
        seen,
      }).kind,
    ).toBe("complete");
    expect(
      interludeOnAdvance({
        mode: "review",
        goalReached: true,
        scoreBefore: 20,
        scoreAfter: 45,
        seen,
      }).kind,
    ).toBe("complete");
    expect(seen).toEqual(unseen);
  });

  it("stays on the drill outside a lesson", () => {
    for (const mode of ["review", "quiz", "slips"] as const) {
      const seen = { point2: false, point3: false };
      expect(
        interludeOnAdvance({
          mode,
          goalReached: false,
          scoreBefore: 20,
          scoreAfter: 50,
          seen,
        }),
      ).toEqual({ kind: "drill", seen });
      expect(
        interludeOnAdvance({
          mode,
          goalReached: false,
          scoreBefore: 60,
          scoreAfter: 85,
          seen,
        }),
      ).toEqual({ kind: "drill", seen });
    }
  });

  it("pauses once when a lesson crosses into core, then into the mastery check", () => {
    const intoCore = interludeOnAdvance({
      mode: "lesson",
      goalReached: false,
      scoreBefore: 20,
      scoreAfter: 45,
      seen: unseen,
    });
    expect(intoCore).toEqual({
      kind: "interlude",
      stage: 2,
      seen: { point2: true, point3: false },
    });

    expect(
      interludeOnAdvance({
        mode: "lesson",
        goalReached: false,
        scoreBefore: 34.9,
        scoreAfter: 35,
        seen: unseen,
      }).kind,
    ).toBe("interlude");
    expect(
      interludeOnAdvance({
        mode: "lesson",
        goalReached: false,
        scoreBefore: 10,
        scoreAfter: 74,
        seen: unseen,
      }),
    ).toMatchObject({ kind: "interlude", stage: 2 });

    const again = interludeOnAdvance({
      mode: "lesson",
      goalReached: false,
      scoreBefore: 20,
      scoreAfter: 50,
      seen: { point2: true, point3: false },
    });
    expect(again).toEqual({
      kind: "drill",
      seen: { point2: true, point3: false },
    });

    const intoCheck = interludeOnAdvance({
      mode: "lesson",
      goalReached: false,
      scoreBefore: 60,
      scoreAfter: 85,
      seen: { point2: true, point3: false },
    });
    expect(intoCheck).toEqual({
      kind: "interlude",
      stage: 3,
      seen: { point2: true, point3: true },
    });
    expect(
      interludeOnAdvance({
        mode: "lesson",
        goalReached: false,
        scoreBefore: 74.9,
        scoreAfter: 75,
        seen: unseen,
      }),
    ).toMatchObject({ kind: "interlude", stage: 3 });
    expect(
      interludeOnAdvance({
        mode: "lesson",
        goalReached: false,
        scoreBefore: 70,
        scoreAfter: 99,
        seen: unseen,
      }),
    ).toMatchObject({ kind: "interlude", stage: 3, seen: { point2: false, point3: true } });

    expect(
      interludeOnAdvance({
        mode: "lesson",
        goalReached: false,
        scoreBefore: 60,
        scoreAfter: 80,
        seen: { point2: false, point3: true },
      }),
    ).toEqual({ kind: "drill", seen: { point2: false, point3: true } });
  });

  it("does not pause when the score stays inside a band or lands on 100", () => {
    expect(
      interludeOnAdvance({
        mode: "lesson",
        goalReached: false,
        scoreBefore: 10,
        scoreAfter: 34,
        seen: unseen,
      }),
    ).toEqual({ kind: "drill", seen: unseen });
    expect(
      interludeOnAdvance({
        mode: "lesson",
        goalReached: false,
        scoreBefore: 35,
        scoreAfter: 60,
        seen: unseen,
      }),
    ).toEqual({ kind: "drill", seen: unseen });
    expect(
      interludeOnAdvance({
        mode: "lesson",
        goalReached: false,
        scoreBefore: 75,
        scoreAfter: 90,
        seen: unseen,
      }),
    ).toEqual({ kind: "drill", seen: unseen });
    expect(
      interludeOnAdvance({
        mode: "lesson",
        goalReached: false,
        scoreBefore: 90,
        scoreAfter: 100,
        seen: unseen,
      }),
    ).toEqual({ kind: "drill", seen: unseen });
    expect(
      interludeOnAdvance({
        mode: "lesson",
        goalReached: false,
        scoreBefore: 10,
        scoreAfter: 80,
        seen: unseen,
      }),
    ).toEqual({
      kind: "interlude",
      stage: 3,
      seen: { point2: false, point3: true },
    });
  });
});
