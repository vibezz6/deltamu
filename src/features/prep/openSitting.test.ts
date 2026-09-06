import { describe, expect, it } from "vitest";
import { openActionLabel, resolveOpenSitting } from "./openSitting";
import { PREP_SITTING_01_SLUG } from "@/features/stem/prep";

describe("resolveOpenSitting", () => {
  it("opens cold with no cursor or completion", () => {
    const open = resolveOpenSitting({ slug: PREP_SITTING_01_SLUG, completed: [], cursorIndex: null });
    expect(open).toMatchObject({ n: "01", mode: "cold", resumeIndex: null });
    expect(openActionLabel(open!)).toBe("Open Sitting 01");
  });

  it("resumes mid-sitting without marking completion", () => {
    const open = resolveOpenSitting({ slug: PREP_SITTING_01_SLUG, completed: [], cursorIndex: 2 });
    expect(open).toMatchObject({ n: "01", mode: "resume", resumeIndex: 2 });
    expect(openActionLabel(open!)).toBe("Resume Sitting 01");
  });

  it("marks done only from completion, never from cursor", () => {
    const open = resolveOpenSitting({ slug: PREP_SITTING_01_SLUG, completed: [PREP_SITTING_01_SLUG], cursorIndex: 3 });
    expect(open?.mode).toBe("done");
    expect(openActionLabel(open!)).toBe("Review Sitting 01");
  });

  it("returns null for unknown slugs", () => {
    expect(resolveOpenSitting({ slug: "nope", completed: [], cursorIndex: null })).toBeNull();
  });
});
