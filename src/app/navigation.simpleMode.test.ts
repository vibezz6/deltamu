import { describe, expect, it } from "vitest";
import { getNavSections } from "@/app/navigation";

describe("getNavSections simple mode", () => {
  it("returns only focused, non-academic items in simple mode (no SAT/College)", () => {
    const sections = getNavSections({ simple: true });
    const labels = sections.flatMap((section) => section.items.map((item) => item.label));
    expect(labels).toEqual(expect.arrayContaining(["Today", "Review", "Settings"]));
    // Simple Mode is its own focused workspace — no SAT/College/admin leakage.
    expect(labels).not.toContain("SAT");
    expect(labels).not.toContain("College");
  });

  it("returns full navigation in full mode", () => {
    const sections = getNavSections({ simple: false });
    const labels = sections.flatMap((section) => section.items.map((item) => item.label));
    expect(labels).toContain("Subjects");
    expect(labels).toContain("Timer");
    expect(labels).toContain("Tracks");
  });
});
