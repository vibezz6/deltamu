import { describe, expect, it } from "vitest";
import {
  buildPlan,
  CANONICAL_MATH_TOPIC_ORDER,
  type PlanTopicInput,
} from "./generate";

/** The seven seeded math topics, given here in a deliberately shuffled order so
 *  the tests prove `buildPlan` imposes the canonical progression itself. */
const SHUFFLED_TOPICS: PlanTopicInput[] = [
  { slug: "percents", title: "Percents" },
  { slug: "geometry-basics", title: "Geometry Basics" },
  { slug: "number-sense", title: "Number Sense" },
  { slug: "algebra-basics", title: "Algebra Basics" },
  { slug: "fractions", title: "Fractions" },
  { slug: "pre-algebra", title: "Pre-Algebra" },
  { slug: "data-statistics", title: "Data & Statistics" },
];

const slugsOf = (items: { topicSlug: string }[]) =>
  items.map((item) => item.topicSlug);

describe("buildPlan — ordering", () => {
  it("imposes the canonical math progression regardless of input order", () => {
    const plan = buildPlan(SHUFFLED_TOPICS, "fractions");
    expect(slugsOf(plan)).toEqual([...CANONICAL_MATH_TOPIC_ORDER]);
  });

  it("carries each topic's title through onto its node", () => {
    const plan = buildPlan(SHUFFLED_TOPICS);
    const fractions = plan.find((item) => item.topicSlug === "fractions");
    expect(fractions?.title).toBe("Fractions");
  });

  it("de-duplicates repeated slugs into a single node", () => {
    const plan = buildPlan([
      { slug: "number-sense", title: "Number Sense" },
      { slug: "number-sense", title: "Number Sense (dupe)" },
      { slug: "fractions", title: "Fractions" },
    ]);
    expect(slugsOf(plan)).toEqual(["number-sense", "fractions"]);
  });
});

describe("buildPlan — mid-progression recommendation", () => {
  const plan = buildPlan(SHUFFLED_TOPICS, "pre-algebra");

  it("marks the recommendation and everything before it as available", () => {
    const available = plan
      .filter((item) => item.state === "available")
      .map((item) => item.topicSlug);
    expect(available).toEqual([
      "number-sense",
      "fractions",
      "percents",
      "pre-algebra",
    ]);
  });

  it("locks only the topics after the recommendation", () => {
    const locked = plan
      .filter((item) => item.state === "locked")
      .map((item) => item.topicSlug);
    expect(locked).toEqual(["algebra-basics", "geometry-basics", "data-statistics"]);
  });

  it("treats earlier topics as available on-ramps, never locked", () => {
    const numberSense = plan.find((i) => i.topicSlug === "number-sense");
    const percents = plan.find((i) => i.topicSlug === "percents");
    expect(numberSense?.state).toBe("available");
    expect(percents?.state).toBe("available");
  });
});

describe("buildPlan — no recommendation", () => {
  const plan = buildPlan(SHUFFLED_TOPICS);

  it("opens only the first topic and locks the rest", () => {
    expect(plan[0]).toMatchObject({ topicSlug: "number-sense", state: "available" });
    expect(plan.slice(1).every((item) => item.state === "locked")).toBe(true);
  });

  it("treats an empty recommendation string the same as none", () => {
    const blank = buildPlan(SHUFFLED_TOPICS, "");
    expect(blank[0].state).toBe("available");
    expect(blank.filter((i) => i.state === "available")).toHaveLength(1);
  });
});

describe("buildPlan — unknown recommended slug", () => {
  const plan = buildPlan(SHUFFLED_TOPICS, "trigonometry");

  it("falls back to the first-available default rather than locking everyone out", () => {
    expect(plan[0]).toMatchObject({ topicSlug: "number-sense", state: "available" });
    expect(plan.filter((item) => item.state === "available")).toHaveLength(1);
    expect(plan.some((item) => item.state === "available")).toBe(true);
  });
});

describe("buildPlan — generation invariants", () => {
  it("only ever emits 'available' or 'locked' (never in_progress/done/skipped)", () => {
    for (const slug of [undefined, "", "number-sense", "geometry-basics", "nope"]) {
      const plan = buildPlan(SHUFFLED_TOPICS, slug);
      for (const item of plan) {
        expect(["available", "locked"]).toContain(item.state);
      }
    }
  });

  it("returns an empty plan for an empty topic set", () => {
    expect(buildPlan([], "fractions")).toEqual([]);
  });

  it("never locks the final topic when it is itself the recommendation", () => {
    const plan = buildPlan(SHUFFLED_TOPICS, "data-statistics");
    expect(plan.every((item) => item.state === "available")).toBe(true);
  });
});
