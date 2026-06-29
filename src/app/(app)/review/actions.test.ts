import { describe, it, expect, vi, beforeEach } from "vitest";

// revalidatePath is a Next runtime API; stub it. The Supabase env + client are
// mocked so the action touches no network/DB.
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/env", () => ({ isSupabaseConfigured: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { recordReviewVerdict } from "@/app/(app)/review/actions";

beforeEach(() => vi.clearAllMocks());

describe("recordReviewVerdict — offline/anonymous-safe no-op", () => {
  it("returns {ok:false} and builds no client when unconfigured", async () => {
    vi.mocked(isSupabaseConfigured).mockReturnValue(false);
    expect(await recordReviewVerdict("rev-1", true)).toEqual({ ok: false });
    expect(createClient).not.toHaveBeenCalled();
  });

  it("returns {ok:false} when nobody is signed in", async () => {
    vi.mocked(isSupabaseConfigured).mockReturnValue(true);
    vi.mocked(createClient).mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: null } }) },
    } as never);
    expect(await recordReviewVerdict("rev-1", true)).toEqual({ ok: false });
  });
});
