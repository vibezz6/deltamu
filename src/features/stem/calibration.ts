// Confidence Calibration — tracks how well a learner's certainty matches reality.
// Ported from the Vite app (v1.0.0-vite) unchanged: pure logic, no I/O.
//
// The four quadrants:
//   sure + correct      = earned confidence (good)
//   sure + wrong        = OVERCONFIDENCE (dangerous — the careless-error source)
//   unsure + correct    = underconfidence (wasted hesitation / re-checking)
//   unsure + wrong      = honest uncertainty (fine — you knew you didn't know)

export type Confidence = "gut" | "think" | "sure";

export interface CalibrationEntry {
  confidence: Confidence;
  correct: boolean;
}

export interface CalibrationSummary {
  total: number;
  overconfident: number; // sure + wrong
  underconfident: number; // unsure + correct
  earned: number; // sure + correct
  /** 0–100: share of "sure" answers that were actually correct. */
  sureAccuracy: number | null;
  verdict: "well-calibrated" | "overconfident" | "underconfident" | "mixed" | null;
}

const isSure = (c: Confidence) => c === "sure";

export function summarizeCalibration(entries: CalibrationEntry[]): CalibrationSummary {
  const total = entries.length;
  if (total === 0) {
    return {
      total: 0,
      overconfident: 0,
      underconfident: 0,
      earned: 0,
      sureAccuracy: null,
      verdict: null,
    };
  }
  let overconfident = 0;
  let underconfident = 0;
  let earned = 0;
  let sureCount = 0;
  let sureCorrect = 0;
  for (const e of entries) {
    if (isSure(e.confidence)) {
      sureCount++;
      if (e.correct) {
        sureCorrect++;
        earned++;
      } else {
        overconfident++;
      }
    } else if (e.correct) {
      underconfident++;
    }
  }
  const sureAccuracy = sureCount > 0 ? Math.round((sureCorrect / sureCount) * 100) : null;

  let verdict: CalibrationSummary["verdict"] = "well-calibrated";
  if (overconfident >= 2 && overconfident > underconfident) verdict = "overconfident";
  else if (underconfident >= 3 && underconfident > overconfident) verdict = "underconfident";
  else if (overconfident > 0 && underconfident > 0) verdict = "mixed";

  // A lone "sure but wrong" answer would otherwise stay "well-calibrated" while
  // sureAccuracy is low/0 — a self-contradictory verdict. Downgrade to "mixed"
  // so the honest message shows. All-sure-correct (sureAccuracy 100) is untouched.
  if (verdict === "well-calibrated" && overconfident > 0 && (sureAccuracy === null || sureAccuracy < 67)) {
    verdict = "mixed";
  }

  return { total, overconfident, underconfident, earned, sureAccuracy, verdict };
}

export function calibrationMessage(s: CalibrationSummary): string | null {
  if (!s.verdict || s.total < 2) return null;
  switch (s.verdict) {
    case "overconfident":
      return `You were sure but wrong ${s.overconfident}×. Overconfidence causes careless errors — slow down when you feel certain.`;
    case "underconfident":
      return `You were unsure but right ${s.underconfident}×. Trust your reasoning more — second-guessing wastes time.`;
    case "mixed":
      return "Your confidence and accuracy don't line up yet. Notice when 'sure' is actually a guess.";
    case "well-calibrated":
      return s.sureAccuracy !== null
        ? `Well calibrated — when you were sure, you were right ${s.sureAccuracy}% of the time.`
        : "Well calibrated this session.";
  }
}

/**
 * Immediate per-answer feedback tying confidence to correctness — the four
 * quadrants the learner should internalize. Returned as a short {tone, text}
 * so the UI can color it. tone: "good" | "warn" | "bad".
 */
export function confidenceFeedback(
  confidence: Confidence,
  correct: boolean,
): { tone: "good" | "warn" | "bad"; text: string } {
  const sure = confidence === "sure";
  if (correct && sure) return { tone: "good", text: "Correct — and you were sure. This skill is solid." };
  if (correct && !sure) return { tone: "warn", text: "Correct — but you weren't sure. Worth one more review later." };
  if (!correct && sure) return { tone: "bad", text: "Wrong — and you were sure. That's a misconception to fix, not a slip." };
  return { tone: "warn", text: "Wrong — but you knew you were unsure. Honest. Let's lock this one in." };
}
