import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  isSupabaseConfigured: vi.fn(),
  createClient: vi.fn(),
  createServiceRoleClient: vi.fn(),
  isServiceRoleConfigured: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/env", () => ({
  isSupabaseConfigured: mocks.isSupabaseConfigured,
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: mocks.createClient,
}));
vi.mock("@/lib/supabase/service", () => ({
  createServiceRoleClient: mocks.createServiceRoleClient,
  isServiceRoleConfigured: mocks.isServiceRoleConfigured,
}));

interface Query {
  select: () => Query;
  eq: () => Query;
  order: () => Query;
  limit: () => Query;
  in: () => Query;
  maybeSingle: () => Promise<unknown>;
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
  api.in = () => api;
  api.maybeSingle = () => Promise.resolve(result);
  api.then = (onFulfilled, onRejected) => Promise.resolve(result).then(onFulfilled, onRejected);
  return api;
}

function signedInUser(id = "user-self") {
  return {
    id,
    email: "ada@example.com",
    user_metadata: { username: "ada" },
  };
}

function studyState(xp: number, createdAt: number) {
  return {
    version: 1,
    dailyGoalXp: 50,
    diagnosticCompletedAt: null,
    mastery: {},
    events: [
      {
        id: `ev-${xp}`,
        nodeId: "place-value",
        kind: "lesson",
        correct: true,
        responseMs: 1000,
        fluency: "fast",
        xpEarned: xp,
        createdAt,
      },
    ],
    updatedAt: createdAt,
  };
}

beforeEach(() => {
  mocks.isSupabaseConfigured.mockReset();
  mocks.createClient.mockReset();
  mocks.createServiceRoleClient.mockReset();
  mocks.isServiceRoleConfigured.mockReset();
});

describe("GET /api/deltamu/scoreboard", () => {
  it("stays empty when Supabase or the service role is not configured", async () => {
    const { GET } = await import("./route");
    mocks.isSupabaseConfigured.mockReturnValue(false);
    mocks.isServiceRoleConfigured.mockReturnValue(true);
    const unconfigured = await GET();
    expect(await unconfigured.json()).toEqual({
      authenticated: false,
      configured: false,
      entries: [],
    });
    expect(mocks.createClient).not.toHaveBeenCalled();

    mocks.isSupabaseConfigured.mockReturnValue(true);
    mocks.isServiceRoleConfigured.mockReturnValue(false);
    const noService = await GET();
    expect(await noService.json()).toEqual({
      authenticated: false,
      configured: false,
      entries: [],
    });
    expect(mocks.createServiceRoleClient).not.toHaveBeenCalled();
  });

  it("stays empty when nobody is signed in", async () => {
    const { GET } = await import("./route");
    mocks.isSupabaseConfigured.mockReturnValue(true);
    mocks.isServiceRoleConfigured.mockReturnValue(true);
    mocks.createClient.mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: null } }) },
    });
    const response = await GET();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      authenticated: false,
      configured: true,
      entries: [],
    });
    expect(mocks.createServiceRoleClient).not.toHaveBeenCalled();
  });

  it("returns 500 when standings cannot be loaded", async () => {
    const { GET } = await import("./route");
    mocks.isSupabaseConfigured.mockReturnValue(true);
    mocks.isServiceRoleConfigured.mockReturnValue(true);
    mocks.createClient.mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: signedInUser() } }) },
    });
    mocks.createServiceRoleClient.mockReturnValue({
      from: () => queryOf({ data: null, error: { message: "db down" } }),
    });
    const failed = await GET();
    expect(failed.status).toBe(500);
    expect(await failed.json()).toMatchObject({
      authenticated: true,
      entries: [],
      error: "Unable to load standings.",
    });

    mocks.createServiceRoleClient.mockImplementation(() => {
      throw new Error("service down");
    });
    const thrown = await GET();
    expect(thrown.status).toBe(500);
    expect((await thrown.json()).error).toBe("Unable to load standings.");
  });

  it("ranks learners and still lists the signed-in user when they have no snapshot", async () => {
    const { GET } = await import("./route");
    const now = Date.now();
    mocks.isSupabaseConfigured.mockReturnValue(true);
    mocks.isServiceRoleConfigured.mockReturnValue(true);
    mocks.createClient.mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: signedInUser() } }) },
    });
    mocks.createServiceRoleClient.mockReturnValue({
      from: (table: string) => {
        if (table === "profiles") {
          return queryOf({
            data: [{ id: "user-friend", display_name: "Grace" }],
            error: null,
          });
        }
        return queryOf({
          data: [
            {
              user_id: "user-friend",
              result: studyState(12, now),
              started_at: new Date(now).toISOString(),
            },
          ],
          error: null,
        });
      },
    });

    const response = await GET();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.authenticated).toBe(true);
    expect(body.entries).toHaveLength(2);
    expect(body.entries[0]).toMatchObject({
      displayName: "Grace",
      isCurrentUser: false,
      weeklyXp: 12,
    });
    expect(body.entries[1]).toMatchObject({
      displayName: "ada",
      isCurrentUser: true,
      entryKey: "self",
      weeklyXp: 0,
    });
    expect(JSON.stringify(body)).not.toContain("@");
  });

  it("reads a legacy snapshot that has no mistakeHistory", async () => {
    const { GET } = await import("./route");
    const now = Date.now();
    mocks.isSupabaseConfigured.mockReturnValue(true);
    mocks.isServiceRoleConfigured.mockReturnValue(true);
    mocks.createClient.mockResolvedValue({
      auth: {
        getUser: async () => ({
          data: { user: { id: "user-self", email: null, user_metadata: {} } },
        }),
      },
    });
    mocks.createServiceRoleClient.mockReturnValue({
      from: (table: string) => {
        if (table === "profiles") {
          return queryOf({
            data: [{ id: "user-self", display_name: "Ada" }],
            error: null,
          });
        }
        return queryOf({
          data: [
            {
              user_id: "user-self",
              result: studyState(8, now),
              started_at: new Date(now).toISOString(),
            },
          ],
          error: null,
        });
      },
    });

    const body = await (await GET()).json();
    expect(body.entries).toHaveLength(1);
    expect(body.entries[0]).toMatchObject({
      displayName: "Ada",
      isCurrentUser: true,
      weeklyXp: 8,
    });
  });
});
