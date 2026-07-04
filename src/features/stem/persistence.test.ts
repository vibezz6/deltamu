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
