import { describe, expect, it } from "vitest";
import { difficultyForMastery, difficultyLabel } from "./difficulty";

describe("mastery difficulty ramp", () => {
  it("maps mastery scores onto warm-up, core, and mastery check", () => {
    expect(difficultyForMastery(0)).toBe(1);
    expect(difficultyForMastery(34)).toBe(1);
    expect(difficultyForMastery(34.9)).toBe(1);
    expect(difficultyForMastery(35)).toBe(2);
    expect(difficultyForMastery(74)).toBe(2);
    expect(difficultyForMastery(74.9)).toBe(2);
    expect(difficultyForMastery(75)).toBe(3);
    expect(difficultyForMastery(80)).toBe(3);
    expect(difficultyForMastery(100)).toBe(3);
  });

  it("labels each level for the drill pill", () => {
    expect(difficultyLabel(1)).toBe("Warm-up");
    expect(difficultyLabel(2)).toBe("Core");
    expect(difficultyLabel(3)).toBe("Mastery check");
  });
});
