import { describe, it, expect } from "vitest";
import {
  summarizeCalibration,
  calibrationMessage,
  confidenceFeedback,
  type CalibrationEntry,
  type Confidence,
} from "@/features/stem/calibration";

const e = (confidence: Confidence, correct: boolean): CalibrationEntry => ({ confidence, correct });

describe("summarizeCalibration", () => {
  it("returns a null verdict for no entries", () => {
    expect(summarizeCalibration([])).toMatchObject({ total: 0, verdict: null, sureAccuracy: null });
  });

  it("counts the four quadrants + sure accuracy", () => {
    const s = summarizeCalibration([
      e("sure", true), // earned
      e("sure", false), // overconfident
      e("think", true), // underconfident
      e("gut", false), // honest uncertainty
    ]);
    expect(s.earned).toBe(1);
    expect(s.overconfident).toBe(1);
    expect(s.underconfident).toBe(1);
    expect(s.sureAccuracy).toBe(50);
  });

  it("flags overconfident when sure-but-wrong dominates (>= 2)", () => {
    expect(summarizeCalibration([e("sure", false), e("sure", false), e("sure", true)]).verdict).toBe(
      "overconfident",
    );
  });

  it("flags underconfident when unsure-but-right dominates (>= 3)", () => {
    expect(summarizeCalibration([e("think", true), e("think", true), e("gut", true)]).verdict).toBe(
      "underconfident",
    );
  });

  it("downgrades a lone sure-but-wrong from well-calibrated to mixed", () => {
    expect(summarizeCalibration([e("sure", false), e("sure", true)]).verdict).toBe("mixed");
  });

  it("stays well-calibrated when every 'sure' answer was right", () => {
    const s = summarizeCalibration([e("sure", true), e("sure", true), e("think", false)]);
    expect(s.verdict).toBe("well-calibrated");
    expect(s.sureAccuracy).toBe(100);
  });
});

describe("calibrationMessage", () => {
  it("is null below 2 entries or with no verdict", () => {
    expect(calibrationMessage(summarizeCalibration([]))).toBeNull();
    expect(calibrationMessage(summarizeCalibration([e("sure", true)]))).toBeNull();
  });

  it("names the overconfidence count", () => {
    const msg = calibrationMessage(
      summarizeCalibration([e("sure", false), e("sure", false), e("sure", true)]),
    );
    expect(msg).toMatch(/sure but wrong 2/i);
  });
});

describe("confidenceFeedback", () => {
  it("maps the four quadrants to the right tone", () => {
    expect(confidenceFeedback("sure", true).tone).toBe("good");
    expect(confidenceFeedback("sure", false).tone).toBe("bad");
    expect(confidenceFeedback("think", true).tone).toBe("warn");
    expect(confidenceFeedback("gut", false).tone).toBe("warn");
  });
});
