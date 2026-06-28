import { describe, it, expect } from "vitest";
import { summarizeCalibration, calibrationMessage, confidenceFeedback } from "@/lib/calibration";

describe("calibration", () => {
  it("flags overconfidence (sure but wrong)", () => {
    const s = summarizeCalibration([
      { confidence: "sure", correct: false },
      { confidence: "sure", correct: false },
      { confidence: "think", correct: true },
    ]);
    expect(s.overconfident).toBe(2);
    expect(s.verdict).toBe("overconfident");
    expect(calibrationMessage(s)).toContain("sure but wrong");
  });

  it("flags underconfidence (unsure but right)", () => {
    const s = summarizeCalibration([
      { confidence: "gut", correct: true },
      { confidence: "gut", correct: true },
      { confidence: "think", correct: true },
    ]);
    expect(s.underconfident).toBe(3);
    expect(s.verdict).toBe("underconfident");
  });

  it("computes sure-accuracy and well-calibrated verdict", () => {
    const s = summarizeCalibration([
      { confidence: "sure", correct: true },
      { confidence: "sure", correct: true },
      { confidence: "gut", correct: false },
    ]);
    expect(s.sureAccuracy).toBe(100);
    expect(s.verdict).toBe("well-calibrated");
  });

  it("does not call a lone sure-but-wrong session well-calibrated", () => {
    const s = summarizeCalibration([
      { confidence: "sure", correct: false },
      { confidence: "gut", correct: false },
      { confidence: "gut", correct: false },
    ]);
    expect(s.overconfident).toBe(1);
    expect(s.sureAccuracy).toBe(0);
    expect(s.verdict).not.toBe("well-calibrated");
    expect(s.verdict).toBe("mixed");
  });

  it("does not call a low sure-accuracy session well-calibrated", () => {
    const s = summarizeCalibration([
      { confidence: "sure", correct: false },
      { confidence: "sure", correct: true },
      { confidence: "gut", correct: false },
    ]);
    expect(s.sureAccuracy).toBe(50);
    expect(s.verdict).not.toBe("well-calibrated");
  });

  it("stays silent below 2 attempts, shows at 2+", () => {
    expect(
      calibrationMessage(summarizeCalibration([{ confidence: "sure", correct: false }])),
    ).toBeNull();
    expect(
      calibrationMessage(
        summarizeCalibration([
          { confidence: "sure", correct: false },
          { confidence: "think", correct: true },
        ]),
      ),
    ).not.toBeNull();
  });

  it("gives per-answer feedback across the four quadrants", () => {
    expect(confidenceFeedback("sure", true).tone).toBe("good");
    expect(confidenceFeedback("sure", false).tone).toBe("bad");
    expect(confidenceFeedback("sure", false).text).toContain("misconception");
    expect(confidenceFeedback("gut", true).tone).toBe("warn");
    expect(confidenceFeedback("gut", false).tone).toBe("warn");
  });
});
