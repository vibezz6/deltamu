import { describe, it, expect, vi, beforeEach } from "vitest";

// `server-only` throws when imported outside an RSC bundle; neutralize it so the
// server module can be unit-tested. The Supabase env + client are mocked so no
// network/DB is touched.
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/env", () => ({ isSupabaseConfigured: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { persistLessonCompletion, persistLessonStarted } from "@/features/stem/persistence";
import type { LessonCompletion } from "@/features/stem/useLessonMachine";

const completion: LessonCompletion = {
  timeSpentSeconds: 90,
  scorePercent: 100,
  attempts: [],
};

function makeBuilder({
  maybeSingleData = null,
  orderData = [],
}: {
  maybeSingleData?: unknown;
  orderData?: unknown[];
} = {}) {
  const updateChain = {
    error: null,
    eq: vi.fn(() => updateChain),
  };
  const builder = {
    select: vi.fn(() => builder),
    eq: vi.fn(() => builder),
    order: vi.fn(async () => ({ data: orderData, error: null })),
    maybeSingle: vi.fn(async () => ({ data: maybeSingleData, error: null })),
    upsert: vi.fn(async () => ({ error: null })),
    insert: vi.fn(async () => ({ error: null })),
    update: vi.fn(() => updateChain),
  };
  return builder;
}

beforeEach(() => vi.clearAllMocks());

describe("persistLessonCompletion — offline/anonymous-safe no-op", () => {
  it("no-ops (and never builds a client) when Supabase is unconfigured", async () => {
    vi.mocked(isSupabaseConfigured).mockReturnValue(false);
    const res = await persistLessonCompletion("integers-absolute-value", completion);
    expect(res).toEqual({ persisted: false, reason: "unconfigured" });
    expect(createClient).not.toHaveBeenCalled();
  });

  it("no-ops when configured but nobody is signed in", async () => {
    vi.mocked(isSupabaseConfigured).mockReturnValue(true);
    vi.mocked(createClient).mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: null } }) },
    } as never);
    const res = await persistLessonCompletion("integers-absolute-value", completion);
    expect(res).toEqual({ persisted: false, reason: "anonymous" });
  });
});

describe("persistLessonCompletion — review item scheduling", () => {
  it("upserts missed review items on user+problem conflict after reading the existing streak", async () => {
    vi.mocked(isSupabaseConfigured).mockReturnValue(true);

    const lessons = makeBuilder({ maybeSingleData: { id: "lesson-1" } });
    const userProgress = makeBuilder();
    const activityDays = makeBuilder();
    const problems = makeBuilder({ orderData: [{ id: "problem-1", sort_order: 1 }] });
    const lessonAttempts = makeBuilder();
    const reviewItems = makeBuilder({ maybeSingleData: { id: "review-1", streak: 2 } });

    const from = vi.fn((table: string) => {
      switch (table) {
        case "lessons":
          return lessons;
        case "user_progress":
          return userProgress;
        case "activity_days":
          return activityDays;
        case "problems":
          return problems;
        case "lesson_attempts":
          return lessonAttempts;
        case "review_items":
          return reviewItems;
        default:
          throw new Error(`Unexpected table ${table}`);
      }
    });

    vi.mocked(createClient).mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: { id: "user-1" } } }) },
      from,
    } as never);

    const result = await persistLessonCompletion("integers-absolute-value", {
      timeSpentSeconds: 120,
      scorePercent: 0,
      attempts: [
        {
          proveItIndex: 0,
          isCorrect: false,
          selected: 1,
          confidence: "think",
          mistakeType: "calculation",
          understood: true,
        },
      ],
    });

    expect(result.persisted).toBe(true);
    expect(result.counts?.reviews).toBe(1);
    expect(reviewItems.select).toHaveBeenCalledWith("id, streak");
    expect(reviewItems.upsert).toHaveBeenCalledTimes(1);
    expect(reviewItems.insert).not.toHaveBeenCalled();
    expect(reviewItems.update).not.toHaveBeenCalled();

    const [row, options] = reviewItems.upsert.mock.calls[0];
    expect(options).toEqual({ onConflict: "user_id,problem_id" });
    expect(row).toMatchObject({
      user_id: "user-1",
      problem_id: "problem-1",
      interval_days: 16,
      streak: 3,
    });
    expect(Number.isNaN(Date.parse(row.due_at))).toBe(false);
    expect(Number.isNaN(Date.parse(row.last_reviewed_at))).toBe(false);
  });
});

describe("persistLessonStarted — offline/anonymous-safe no-op", () => {
  it("no-ops (and never builds a client) when Supabase is unconfigured", async () => {
    vi.mocked(isSupabaseConfigured).mockReturnValue(false);
    const res = await persistLessonStarted("integers-absolute-value");
    expect(res).toEqual({ persisted: false, reason: "unconfigured" });
    expect(createClient).not.toHaveBeenCalled();
  });

  it("no-ops when configured but nobody is signed in", async () => {
    vi.mocked(isSupabaseConfigured).mockReturnValue(true);
    vi.mocked(createClient).mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: null } }) },
    } as never);
    const res = await persistLessonStarted("integers-absolute-value");
    expect(res).toEqual({ persisted: false, reason: "anonymous" });
  });
});
