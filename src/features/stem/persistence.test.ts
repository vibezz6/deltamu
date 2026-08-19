import { describe, it, expect, vi, beforeEach } from "vitest";

// `server-only` throws when imported outside an RSC bundle; neutralize it so the
// server module can be unit-tested. The Supabase env + client are mocked so no
// network/DB is touched.
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/env", () => ({ isSupabaseConfigured: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import {
  loadLessonCursor,
  persistLessonCompletion,
  persistLessonCursor,
  persistLessonStarted,
} from "@/features/stem/persistence";
import type { LessonCompletion } from "@/features/stem/desk/types";

const completion: LessonCompletion = {
  timeSpentSeconds: 90,
  scorePercent: 100,
  attempts: [],
};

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

const sampleCursor = {
  v: 1 as const,
  slug: "integers-absolute-value",
  index: 4,
  closed: false,
  revealed: {},
  selected: {},
  verdicts: {},
  extraReps: [],
};

describe("persistLessonCursor — offline/anonymous-safe no-op", () => {
  it("no-ops (and never builds a client) when Supabase is unconfigured", async () => {
    vi.mocked(isSupabaseConfigured).mockReturnValue(false);
    const res = await persistLessonCursor("integers-absolute-value", sampleCursor);
    expect(res).toEqual({ persisted: false, reason: "unconfigured" });
    expect(createClient).not.toHaveBeenCalled();
  });

  it("no-ops when configured but nobody is signed in", async () => {
    vi.mocked(isSupabaseConfigured).mockReturnValue(true);
    vi.mocked(createClient).mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: null } }) },
    } as never);
    const res = await persistLessonCursor("integers-absolute-value", sampleCursor);
    expect(res).toEqual({ persisted: false, reason: "anonymous" });
  });

  it("does not write a cursor onto a completed lesson", async () => {
    vi.mocked(isSupabaseConfigured).mockReturnValue(true);
    const update = vi.fn();
    vi.mocked(createClient).mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: { id: "u1" } } }) },
      from: (table: string) => {
        if (table === "lessons") {
          return {
            select: () => ({
              eq: () => ({
                eq: () => ({
                  maybeSingle: async () => ({ data: { id: "lid" } }),
                }),
              }),
            }),
          };
        }
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { id: "p1", status: "completed" },
                }),
              }),
            }),
          }),
          update,
        };
      },
    } as never);
    const res = await persistLessonCursor("integers-absolute-value", sampleCursor);
    expect(res).toEqual({ persisted: false, reason: "already-completed" });
    expect(update).not.toHaveBeenCalled();
  });
});

describe("loadLessonCursor — offline/anonymous-safe no-op", () => {
  it("returns null when Supabase is unconfigured", async () => {
    vi.mocked(isSupabaseConfigured).mockReturnValue(false);
    expect(await loadLessonCursor("integers-absolute-value")).toBeNull();
    expect(createClient).not.toHaveBeenCalled();
  });
});

