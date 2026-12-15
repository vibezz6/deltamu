import { describe, expect, it } from "vitest";
import { getNode, KNOWLEDGE_GRAPH } from "./graph";
import { createInitialState } from "./mastery";
import { answerMentorQuery, generateMentorBriefing, readableMath, toPlainMath } from "./mentorEngine";
import { calculusTrackStats } from "./taskFeed";
import type { NodeMastery } from "./types";

const NOW = new Date(2026, 11, 10, 12, 0, 0).getTime();
const DAY = 24 * 60 * 60 * 1000;

function assertClosed(text: string) {
  expect(text.includes("$")).toBe(false);
  expect((text.match(/\$/g) ?? []).length % 2).toBe(0);
}

function mastered(nodeId: string, dueAt: number): NodeMastery {
  return {
    nodeId,
    status: "mastered",
    masteryScore: 100,
    stabilityDays: 2,
    reps: 2,
    lapses: 0,
    lastReviewedAt: NOW - 3 * DAY,
    dueAt,
    avgResponseMs: 1200,
    updatedAt: NOW,
    everMastered: true,
  };
}

describe("generateMentorBriefing", () => {
  it("sends a new learner to the diagnostic without raw TeX", () => {
    const briefing = generateMentorBriefing(createInitialState(NOW), NOW);
    expect(briefing.ctaHref).toBe("/diagnostic");
    expect(briefing.ctaLabel).toBe("Start diagnostic");
    expect(briefing.headline.length).toBeGreaterThan(0);
    assertClosed(briefing.headline);
    assertClosed(briefing.body);
  });

  it("prefers an open slip, then a due review", () => {
    const slipped = createInitialState(NOW);
    slipped.mistakeHistory = [
      {
        patternId: "column",
        nodeId: "place-value",
        diagnosis: "The tens digit was read as ones, so $70$ became $7$.",
        count: 2,
        lastSeenAt: NOW,
      },
    ];
    const slipBrief = generateMentorBriefing(slipped, NOW);
    expect(slipBrief.ctaHref).toBe("/session/place-value");
    expect(slipBrief.body).toContain("$70$");
    expect(slipBrief.body).toContain("$7$");
    expect((slipBrief.body.match(/\$/g) ?? []).length % 2).toBe(0);
    expect(slipBrief.body).toContain("tens");

    const quadratic = createInitialState(NOW);
    quadratic.diagnosticCompletedAt = NOW;
    quadratic.mistakeHistory = [
      {
        patternId: "expand",
        nodeId: "quadratic-formula",
        diagnosis: "The quadratic $ax^2 + bx + c$ was left unfactored.",
        count: 1,
        lastSeenAt: NOW,
      },
    ];
    const quadBrief = generateMentorBriefing(quadratic, NOW);
    expect(quadBrief.body).toContain("$ax^2 + bx + c$");
    expect((quadBrief.body.match(/\$/g) ?? []).length % 2).toBe(0);

    const due = createInitialState(NOW);
    due.diagnosticCompletedAt = NOW;
    due.mastery["place-value"] = mastered("place-value", NOW - 1000);
    const dueBrief = generateMentorBriefing(due, NOW);
    expect(dueBrief.ctaHref).toBe("/session/place-value?mode=review");
    assertClosed(dueBrief.body);
  });
});

describe("answerMentorQuery", () => {
  it("cites place value from a title, a node id, and a worked example", () => {
    const byTitle = answerMentorQuery({
      question: "Explain place value and expanded form",
      now: NOW,
    });
    expect(byTitle.mode).toBe("deterministic");
    expect(byTitle.citedNodes[0]?.id).toBe("place-value");
    expect(byTitle.suggestedActions[0]?.href).toBe("/session/place-value");
    assertClosed(byTitle.reply);
    expect(byTitle.reply.toLowerCase()).toContain("place");

    const byId = answerMentorQuery({ question: "What is node place-value?", now: NOW });
    expect(byId.citedNodes[0]?.id).toBe("place-value");

    const byExample = answerMentorQuery({
      question: "Read a digit's true value",
      now: NOW,
    });
    expect(byExample.citedNodes.some((node) => node.id === "place-value")).toBe(true);
    assertClosed(byExample.reply);
  });

  it("grounds calculus-path and open-slip questions in the graph", () => {
    const state = createInitialState(NOW);
    state.mistakeHistory = [
      {
        patternId: "column",
        nodeId: "place-value",
        diagnosis: "The tens digit was read as ones.",
        count: 1,
        lastSeenAt: NOW,
      },
    ];
    const slip = answerMentorQuery({
      question: "Why do I keep slipping on place value?",
      state,
      now: NOW,
    });
    expect(slip.citedNodes[0]?.id).toBe("place-value");
    expect(slip.reply).toContain("tens digit");
    expect(slip.suggestedActions[0]?.href).toBe("/session/place-value");
    assertClosed(slip.reply);

    const track = calculusTrackStats(state);
    const calculus = answerMentorQuery({
      question: "Where am I on the calculus path?",
      state,
      now: NOW,
    });
    expect(calculus.reply).toContain(`${track.mastered} of ${track.total}`);
    expect(calculus.citedNodes.length).toBeGreaterThan(0);
    expect(
      calculus.citedNodes.some((cited) =>
        KNOWLEDGE_GRAPH.some((node) => node.id === cited.id && node.domain === "calculus"),
      ) || calculus.reply.includes("Calculus track"),
    ).toBe(true);
    assertClosed(calculus.reply);
  });

  it("strips unclosed dollar signs from source text", () => {
    expect(toPlainMath("value $10$ and a broken $")).toBe("value 10 and a broken");
    expect(toPlainMath("pairs $y$ and $x$")).not.toContain("$");
  });

  it("tailors the reply to mentor mode and puts a pinned topic first", () => {
    const socratic = answerMentorQuery({
      question: "Explain place value",
      mentorMode: "socratic",
      now: NOW,
    });
    expect(socratic.mentorMode).toBe("socratic");
    expect(socratic.citedNodes[0]?.id).toBe("place-value");
    expect(socratic.reply).toContain("?");
    expect(socratic.formula).toBe(getNode("place-value")?.formula);
    expect(socratic.derivationSteps?.length).toBe(3);
    assertClosed(socratic.reply);
    for (const step of socratic.derivationSteps ?? []) assertClosed(step);

    const pinned = answerMentorQuery({
      question: "Explain place value",
      pinnedNodeId: "quadratic-formula",
      mentorMode: "walkthrough",
      now: NOW,
    });
    expect(pinned.mentorMode).toBe("walkthrough");
    expect(pinned.citedNodes[0]?.id).toBe("quadratic-formula");
    expect(pinned.formula).toContain("sqrt");
    expect(pinned.reply.toLowerCase()).toContain("walk");
    assertClosed(pinned.reply);
    for (const step of pinned.derivationSteps ?? []) assertClosed(step);

    const slipped = createInitialState(NOW);
    slipped.mistakeHistory = [
      {
        patternId: "column",
        nodeId: "place-value",
        diagnosis: "The tens digit was read as ones.",
        count: 1,
        lastSeenAt: NOW,
      },
    ];
    const diagnosed = answerMentorQuery({
      question: "What happened?",
      state: slipped,
      mentorMode: "diagnose",
      pinnedNodeId: "place-value",
      now: NOW,
    });
    expect(diagnosed.citedNodes[0]?.id).toBe("place-value");
    expect(diagnosed.reply).toContain("tens digit");
    assertClosed(diagnosed.reply);

    const quiz = answerMentorQuery({
      question: "Quiz me",
      mentorMode: "quiz",
      pinnedNodeId: "place-value",
      now: NOW,
    });
    expect(quiz.reply.toLowerCase()).toContain("check");
    expect(quiz.reply).not.toContain("700");
    assertClosed(quiz.reply);
  });

  it("formats LaTeX fractions cleanly in readableMath without mangling them", () => {
    expect(readableMath("$\\frac{1}{3} + \\frac{2}{5}$")).toBe("1/3 + 2/5");
    expect(readableMath("$\\dfrac{x^2-9}{x-3}$")).toBe("(x^2-9)/(x-3)");
  });
});
