// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { SessionSummary } from "@/features/stem/SessionSummary";

afterEach(cleanup);

type Props = Parameters<typeof SessionSummary>[0];

const makeProps = (over: Partial<Props> = {}): Props => ({
  lessonTitle: "Fractions Basics",
  quizGrade: "ok",
  debriefText: "",
  plannedMinutes: null,
  attempts: 0,
  correct: 0,
  accuracy: 0,
  allQuizDone: false,
  correctQuiz: 0,
  totalQuiz: 0,
  quizScorePercent: 0,
  missedItemsCalibrated: [],
  commonMistakeType: { type: "calculation", count: 0 },
  calibration: [],
  nextLesson: null,
  hasJot: false,
  timerFormatted: "00:00",
  onContinue: vi.fn(),
  onStartNext: vi.fn(),
  onBack: vi.fn(),
  ...over,
});

describe("SessionSummary", () => {
  it("uses the lesson title as the verdict when there's no debrief text", () => {
    render(<SessionSummary {...makeProps({ debriefText: "", lessonTitle: "Fractions Basics" })} />);
    expect(screen.getByText("Fractions Basics")).toBeTruthy();
  });

  it("shows em-dash gauges before any attempts", () => {
    render(<SessionSummary {...makeProps({ attempts: 0, allQuizDone: false })} />);
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(2);
  });

  it("shows the accuracy % and the Prove-It ratio once answered", () => {
    render(
      <SessionSummary
        {...makeProps({ attempts: 4, accuracy: 75, allQuizDone: true, correctQuiz: 3, totalQuiz: 4 })}
      />,
    );
    expect(screen.getByText("75%")).toBeTruthy();
    expect(screen.getByText("3/4")).toBeTruthy();
  });

  it("reveals missed items with the correct answer", () => {
    render(
      <SessionSummary
        {...makeProps({
          missedItemsCalibrated: [
            {
              n: 2,
              question: "3/5 x 2/7?",
              yourAnswer: "5/12",
              correctAnswer: "6/35",
              sureWrong: true,
              feedbackText: "Sure but wrong — slow down.",
            },
          ],
        })}
      />,
    );
    expect(screen.getByText(/review your misses/i)).toBeTruthy();
    expect(screen.getByText(/^Q2:/)).toBeTruthy();
    expect(screen.getByText("Correct: 6/35")).toBeTruthy();
  });

  it("shows the focus-area line only when a mistake repeats (count >= 2)", () => {
    const { rerender } = render(
      <SessionSummary {...makeProps({ commonMistakeType: { type: "attention", count: 1 } })} />,
    );
    expect(screen.queryByText(/focus area for next session/i)).toBeNull();

    rerender(
      <SessionSummary {...makeProps({ commonMistakeType: { type: "attention", count: 3 } })} />,
    );
    expect(screen.getByText(/focus area for next session/i)).toBeTruthy();
  });

  it("offers the next lesson and fires onStartNext", () => {
    const onStartNext = vi.fn();
    render(
      <SessionSummary
        {...makeProps({ nextLesson: { title: "Fraction Operations", hook: "Scale recipes." }, onStartNext })}
      />,
    );
    expect(screen.getByText("Fraction Operations")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /start next now/i }));
    expect(onStartNext).toHaveBeenCalledTimes(1);
  });

  it("wires the Continue and Back actions", () => {
    const onContinue = vi.fn();
    const onBack = vi.fn();
    render(<SessionSummary {...makeProps({ onContinue, onBack })} />);
    fireEvent.click(screen.getByRole("button", { name: /^continue/i }));
    fireEvent.click(screen.getByRole("button", { name: /^back$/i }));
    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("recaps the lesson's key ideas when provided", () => {
    render(<SessionSummary {...makeProps({ keyPoints: ["Integers", "Absolute value = distance"] })} />);
    expect(screen.getByText(/key ideas/i)).toBeTruthy();
    expect(screen.getByText("Absolute value = distance")).toBeTruthy();
  });

  it("omits the key-ideas recap when there are none", () => {
    render(<SessionSummary {...makeProps({ keyPoints: [] })} />);
    expect(screen.queryByText(/key ideas/i)).toBeNull();
  });
});
