import { describe, expect, it } from "vitest";
import { CALIBRATION_QUESTIONS, type TopicSlug } from "./questions";
import { computeCalibration, type CalibrationResponse } from "./result";

/**
 * Build a response for a real question id, marking it answered+correct,
 * answered+incorrect, or skipped. Keeps the test data faithful to the actual
 * question set (topic slugs come straight from the bundled questions).
 */
function respond(
  questionId: string,
  outcome: "correct" | "incorrect" | "skip",
): CalibrationResponse {
  const question = CALIBRATION_QUESTIONS.find((q) => q.id === questionId);
  if (!question) throw new Error(`unknown question id: ${questionId}`);
  return {
    questionId,
    topicSlug: question.topicSlug,
    selectedIndex: outcome === "skip" ? null : 0,
    correct: outcome === "correct",
  };
}

const ALL_IDS = CALIBRATION_QUESTIONS.map((q) => q.id);

describe("computeCalibration — strong run", () => {
  // Solid on the basics (number-sense, fractions, percents); pre-algebra shaky.
  const responses: CalibrationResponse[] = [
    respond("ns-1", "correct"),
    respond("ns-2", "correct"),
    respond("ns-3", "correct"),
    respond("fr-1", "correct"),
    respond("fr-2", "correct"),
    respond("fr-3", "correct"),
    respond("pc-1", "correct"),
    respond("pc-2", "correct"),
    respond("pc-3", "correct"),
    respond("pa-1", "incorrect"),
    respond("pa-2", "incorrect"),
    respond("pa-3", "incorrect"),
  ];

  it("recommends the first topic with room to grow", () => {
    const result = computeCalibration(responses);
    expect(result.recommendedTopicSlug).toBe<TopicSlug>("pre-algebra");
  });

  it("credits the mastered basics as strengths", () => {
    const result = computeCalibration(responses);
    expect(result.strengths).toEqual([
      "Number Sense",
      "Fractions",
      "Percents",
    ]);
  });

  it("frames the next topic as something to build on", () => {
    const result = computeCalibration(responses);
    expect(result.buildOn).toEqual(["Pre-Algebra"]);
  });

  it("never leaks score/deficit language into the result shape", () => {
    const result = computeCalibration(responses);
    const serialized = JSON.stringify(result).toLowerCase();
    for (const banned of ["score", "wrong", "fail", "incorrect", "/12"]) {
      expect(serialized).not.toContain(banned);
    }
  });
});

describe("computeCalibration — all attempted topics strong", () => {
  it("nudges one step past the last strength, capped at the final topic", () => {
    const allCorrect = ALL_IDS.map((id) => respond(id, "correct"));
    const result = computeCalibration(allCorrect);
    // Strong everywhere through pre-algebra (the last topic) → stays there.
    expect(result.recommendedTopicSlug).toBe<TopicSlug>("pre-algebra");
    expect(result.strengths).toEqual([
      "Number Sense",
      "Fractions",
      "Percents",
      "Pre-Algebra",
    ]);
    expect(result.buildOn).toEqual(["Pre-Algebra"]);
  });

  it("steps forward from an early strength when later topics are unseen", () => {
    // Only number-sense attempted, and aced → recommend the next topic.
    const result = computeCalibration([
      respond("ns-1", "correct"),
      respond("ns-2", "correct"),
      respond("ns-3", "correct"),
    ]);
    expect(result.recommendedTopicSlug).toBe<TopicSlug>("fractions");
    expect(result.strengths).toEqual(["Number Sense"]);
    expect(result.buildOn).toEqual(["Fractions"]);
  });
});

describe("computeCalibration — shaky run", () => {
  // Wobbly from the very start: number-sense is the gentlest place to begin.
  const responses: CalibrationResponse[] = [
    respond("ns-1", "correct"),
    respond("ns-2", "incorrect"),
    respond("ns-3", "incorrect"),
    respond("fr-1", "correct"),
    respond("fr-2", "incorrect"),
    respond("fr-3", "incorrect"),
    respond("pc-1", "correct"),
    respond("pc-2", "incorrect"),
    respond("pc-3", "incorrect"),
  ];

  it("recommends the gentlest starting line", () => {
    const result = computeCalibration(responses);
    expect(result.recommendedTopicSlug).toBe<TopicSlug>("number-sense");
  });

  it("claims no false strengths but offers topics to build on", () => {
    const result = computeCalibration(responses);
    expect(result.strengths).toEqual([]);
    expect(result.buildOn).toEqual(["Number Sense", "Fractions", "Percents"]);
  });
});

describe("computeCalibration — everything skipped", () => {
  const responses: CalibrationResponse[] = ALL_IDS.map((id) =>
    respond(id, "skip"),
  );

  it("offers a calm entry point with no signal", () => {
    const result = computeCalibration(responses);
    expect(result.recommendedTopicSlug).toBe<TopicSlug>("number-sense");
    expect(result.strengths).toEqual([]);
    expect(result.buildOn).toEqual(["Number Sense"]);
  });

  it("treats an empty response list the same way", () => {
    const result = computeCalibration([]);
    expect(result.recommendedTopicSlug).toBe<TopicSlug>("number-sense");
    expect(result.strengths).toEqual([]);
    expect(result.buildOn).toEqual(["Number Sense"]);
  });
});
