// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from "vitest";
import React from "react";
import { render, screen, cleanup } from "@testing-library/react";

// Render next/link as a plain anchor so deep-link hrefs are assertable without
// the App Router context.
vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string | { toString(): string };
    children: React.ReactNode;
  }) =>
    React.createElement(
      "a",
      { href: typeof href === "string" ? href : String(href), ...rest },
      children,
    ),
}));

import { SkillMap, type SkillMapNode } from "@/features/plan/SkillMap";

afterEach(cleanup);

const node = (over: Partial<SkillMapNode> = {}): SkillMapNode => ({
  topicSlug: "number-sense",
  title: "Number Sense",
  state: "available",
  lessonCount: 3,
  href: "/learn/integers-absolute-value",
  ...over,
});

describe("SkillMap", () => {
  it("renders nothing for an empty plan", () => {
    const { container } = render(<SkillMap nodes={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it("deep-links an open topic to its entry lesson", () => {
    render(<SkillMap nodes={[node({ href: "/learn/integers-absolute-value" })]} />);
    const link = screen.getByRole("link", { name: /Number Sense/i });
    expect(link.getAttribute("href")).toBe("/learn/integers-absolute-value");
  });

  it("marks the deepest available topic 'Start here'", () => {
    render(
      <SkillMap
        nodes={[
          node({ topicSlug: "number-sense", title: "Number Sense", state: "done" }),
          node({
            topicSlug: "fractions",
            title: "Fractions",
            state: "available",
            href: "/learn/fractions-basics",
          }),
        ]}
      />,
    );
    expect(screen.getByText("Start here")).toBeTruthy();
  });

  it("a locked topic offers only a deep-linked skip-ahead (no primary link)", () => {
    render(
      <SkillMap
        nodes={[
          node({
            topicSlug: "geometry-basics",
            title: "Geometry Basics",
            state: "locked",
            href: "/learn/perimeter-area",
          }),
        ]}
      />,
    );
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute("href")).toBe("/learn/perimeter-area");
    expect(screen.getByText("Jump ahead")).toBeTruthy();
  });

  it("shows within-topic progress once some lessons are done", () => {
    render(<SkillMap nodes={[node({ lessonCount: 5, completedCount: 3 })]} />);
    expect(screen.getByText(/3 of 5 done/i)).toBeTruthy();
  });

  it("shows a plain lesson count when nothing is done", () => {
    render(<SkillMap nodes={[node({ lessonCount: 5 })]} />);
    expect(screen.getByText(/5 lessons/i)).toBeTruthy();
  });
});
