import { describe, expect, it } from "vitest";
import { migrate, nextSitting, trackProgress } from "@/features/prep/store";

function memStore(seed: Record<string, string> = {}) {
  const data = new Map(Object.entries(seed));
  return {
    getItem: (key: string) => (data.has(key) ? data.get(key)! : null),
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
}

describe("schema v2 migrate", () => {
  it("is a no-op on fresh installs and keeps valid data", () => {
    const store = memStore({
      prep_notebook: JSON.stringify([{ id: "a" }]),
      simplework_local_progress: "1|prep-whole-numbers|prep-whole-numbers",
    });
    expect(migrate(store)).toEqual({ healed: [] });
    expect(store.getItem("prep_notebook")).toBe(JSON.stringify([{ id: "a" }]));
  });

  it("heals corrupt keys only, never wipes valid ones", () => {
    const store = memStore({
      prep_notebook: "not-json[[",
      prep_pins: JSON.stringify([{ id: "p" }]),
      simplework_local_progress: "garbage",
    });
    const { healed } = migrate(store);
    expect(healed).toContain("prep_notebook");
    expect(healed).toContain("simplework_local_progress");
    expect(healed).not.toContain("prep_pins");
    expect(store.getItem("prep_notebook")).toBe("[]");
    expect(store.getItem("prep_pins")).toBe(JSON.stringify([{ id: "p" }]));
  });
});

describe("track progress", () => {
  const track = ["prep-a", "prep-b", "prep-c"];

  it("maps not_started / in_progress / done honestly", () => {
    expect(trackProgress(track, null).map((t) => t.status)).toEqual([
      "not_started",
      "not_started",
      "not_started",
    ]);
    expect(
      trackProgress(track, { v: 1, completed: [], lastSlug: "prep-b" }).map((t) => t.status),
    ).toEqual(["not_started", "in_progress", "not_started"]);
    expect(
      trackProgress(track, { v: 1, completed: ["prep-a"], lastSlug: "prep-a" }).map(
        (t) => t.status,
      ),
    ).toEqual(["done", "not_started", "not_started"]);
  });

  it("nextSitting resumes in-progress before first not-done", () => {
    expect(nextSitting(track, null)).toBe("prep-a");
    expect(
      nextSitting(track, { v: 1, completed: ["prep-a"], lastSlug: "prep-b" }),
    ).toBe("prep-b");
    expect(
      nextSitting(track, { v: 1, completed: ["prep-a"], lastSlug: "prep-a" }),
    ).toBe("prep-b");
    expect(
      nextSitting(track, { v: 1, completed: track, lastSlug: "prep-c" }),
    ).toBeNull();
  });
});
