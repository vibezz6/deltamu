import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  isSupabaseConfigured: vi.fn(),
  createClient: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/env", () => ({
  isSupabaseConfigured: mocks.isSupabaseConfigured,
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: mocks.createClient,
}));

interface Query {
  select: () => Query;
  eq: () => Query;
  order: () => Query;
  limit: () => Query;
  then: (
    onFulfilled: (value: unknown) => unknown,
    onRejected?: (reason: unknown) => unknown,
  ) => Promise<unknown>;
}

function queryOf(result: unknown): Query {
  const api = {} as Query;
  api.select = () => api;
  api.eq = () => api;
  api.order = () => api;
  api.limit = () => api;
  api.then = (onFulfilled, onRejected) => Promise.resolve(result).then(onFulfilled, onRejected);
  return api;
}

beforeEach(() => {
  mocks.isSupabaseConfigured.mockReset();
  mocks.createClient.mockReset();
});

describe("GET /api/telemetry", () => {
  it("stays local when Supabase is off, signed out, or the query throws", async () => {
    const { GET } = await import("./route");
    mocks.isSupabaseConfigured.mockReturnValue(false);
    const offline = await GET();
    expect(offline.status).toBe(200);
    expect(await offline.json()).toEqual({
      ok: true,
      authenticated: false,
      source: "local",
    });
    expect(mocks.createClient).not.toHaveBeenCalled();

    mocks.isSupabaseConfigured.mockReturnValue(true);
    mocks.createClient.mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: null } }) },
    });
    const signedOut = await GET();
    expect(await signedOut.json()).toEqual({
      ok: true,
      authenticated: false,
      source: "local",
    });

    mocks.createClient.mockRejectedValue(new Error("cookies unavailable"));
    const thrown = await GET();
    expect(thrown.status).toBe(200);
    expect(await thrown.json()).toMatchObject({ ok: true, source: "local" });
  });

  it("reconstructs an operative profile from mastery and study rows", async () => {
    const { GET } = await import("./route");
    mocks.isSupabaseConfigured.mockReturnValue(true);
    mocks.createClient.mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: { id: "user-1" } } }) },
      from: (table: string) => {
        if (table === "dm_node_mastery") {
          return queryOf({
            data: [
              {
                node_id: "place-value",
                status: "mastered",
                mastery_score: 100,
                stability_days: 4.5,
                reps: 3,
                lapses: 0,
                last_reviewed_at: "2026-12-10T15:00:00.000Z",
                due_at: "2026-12-20T15:00:00.000Z",
                avg_response_ms: 900,
                updated_at: "2026-12-10T15:00:00.000Z",
              },
            ],
            error: null,
          });
        }
        return queryOf({
          data: [
            {
              event_id: "ev-1",
              node_id: "place-value",
              kind: "lesson",
              is_correct: true,
              response_ms: 900,
              fluency: "fast",
              xp_earned: 20,
              created_at: "2026-12-10T15:00:00.000Z",
            },
          ],
          error: null,
        });
      },
    });

    const response = await GET();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.ok).toBe(true);
    expect(body.authenticated).toBe(true);
    expect(body.source).toBe("supabase");
    expect(body.profile.masteredCount).toBeGreaterThanOrEqual(1);
    expect(body.profile.totalNodes).toBe(63);
    expect(body.profile.totalXp).toBe(20);
    expect(body.profile.badges.find((badge: { id: string }) => badge.id === "fire-steward")?.earned).toBe(
      true,
    );
    expect(body.briefing.headline).toEqual(expect.any(String));
    expect(body.briefing.ctaHref).toEqual(expect.any(String));
    expect(body.syncedAt).toEqual(expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/));
  });

  it("returns local when the mastery table errors", async () => {
    const { GET } = await import("./route");
    mocks.isSupabaseConfigured.mockReturnValue(true);
    mocks.createClient.mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: { id: "user-1" } } }) },
      from: () => queryOf({ data: null, error: { message: "relation missing" } }),
    });
    const response = await GET();
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      ok: true,
      authenticated: false,
      source: "local",
    });
  });
});
