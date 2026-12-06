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
  delete: () => Query;
  insert: () => Query;
  update: () => Query;
  upsert: () => Query;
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
  api.delete = () => api;
  api.insert = () => api;
  api.update = () => api;
  api.upsert = () => api;
  api.maybeSingle = () => Promise.resolve(result);
  api.then = (onFulfilled, onRejected) => Promise.resolve(result).then(onFulfilled, onRejected);
  return api;
}

function nodeMastery(updatedAt: number, status: "learning" | "mastered" = "learning") {
  return {
    nodeId: "place-value",
    status,
    masteryScore: status === "mastered" ? 100 : 40,
    stabilityDays: 4,
    reps: 2,
    lapses: 0,
    lastReviewedAt: updatedAt,
    dueAt: updatedAt + 1000,
    avgResponseMs: 1200,
    updatedAt,
    everMastered: status === "mastered",
  };
}

function studyEvent(id: string, createdAt: number) {
  return {
    id,
    nodeId: "place-value",
    kind: "lesson" as const,
    correct: false,
    responseMs: 1000,
    fluency: "slow" as const,
    xpEarned: 0,
    createdAt,
  };
}

const savedSlip = {
  patternId: "tens-ones",
  nodeId: "place-value",
  diagnosis: "The tens digit was read as ones.",
  count: 2,
  lastSeenAt: 1500,
};

function snapshotState(overrides: Record<string, unknown> = {}) {
  return {
    version: 1,
    dailyGoalXp: 80,
    diagnosticCompletedAt: 1111,
    mastery: { "place-value": nodeMastery(1500, "mastered") },
    events: [studyEvent("ev-snap", 1500)],
    mistakeHistory: [savedSlip],
    updatedAt: 1500,
    ...overrides,
  };
}

async function loadRoute() {
  vi.resetModules();
  return import("./route");
}

function postRequest(body: string) {
  return new Request("http://127.0.0.1/api/deltamu/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
}

beforeEach(() => {
  mocks.isSupabaseConfigured.mockReset();
  mocks.createClient.mockReset();
  mocks.createServiceRoleClient.mockReset();
  mocks.isServiceRoleConfigured.mockReset();
});

describe("GET /api/deltamu/sync", () => {
  it("stays anonymous when Supabase is not configured", async () => {
    mocks.isSupabaseConfigured.mockReturnValue(false);
    const { GET } = await loadRoute();
    const response = await GET();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ authenticated: false, configured: false });
    expect(mocks.createClient).not.toHaveBeenCalled();
  });

  it("stays anonymous when nobody is signed in", async () => {
    mocks.isSupabaseConfigured.mockReturnValue(true);
    const from = vi.fn();
    mocks.createClient.mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: null } }) },
      from,
    });
    const { GET } = await loadRoute();
    const response = await GET();
    expect(await response.json()).toEqual({ authenticated: false, configured: true });
    expect(from).not.toHaveBeenCalled();
  });

  it("returns the snapshot when dm tables are unavailable", async () => {
    mocks.isSupabaseConfigured.mockReturnValue(true);
    const tables: string[] = [];
    const from = vi.fn((table: string) => {
      tables.push(table);
      if (table === "dm_node_mastery") {
        return queryOf({ data: null, error: { message: "missing" }, status: 404 });
      }
      return queryOf({
        data: { id: "snap-1", result: snapshotState() },
        error: null,
        status: 200,
      });
    });
    mocks.createClient.mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: { id: "user-1" } } }) },
      from,
    });
    const { GET } = await loadRoute();
    const first = await GET();
    const body = await first.json();
    expect(body.storage).toBe("placement_sessions");
    expect(body.state.dailyGoalXp).toBe(80);
    expect(body.state.diagnosticCompletedAt).toBe(1111);
    expect(body.state.mistakeHistory).toEqual([savedSlip]);

    tables.length = 0;
    await GET();
    expect(tables).not.toContain("dm_node_mastery");
    expect(tables).toContain("placement_sessions");
  });

  it("returns a snapshot, including null, when dm tables exist but are empty", async () => {
    mocks.isSupabaseConfigured.mockReturnValue(true);
    const from = vi.fn((table: string) => {
      if (table === "placement_sessions") {
        return queryOf({ data: null, error: null, status: 200 });
      }
      return queryOf({ data: [], error: null, status: 200 });
    });
    mocks.createClient.mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: { id: "user-1" } } }) },
      from,
    });
    const { GET } = await loadRoute();
    const empty = await GET();
    expect((await empty.json()).state).toBeNull();

    from.mockImplementation((table: string) => {
      if (table === "placement_sessions") {
        return queryOf({
          data: { id: "snap-1", result: snapshotState() },
          error: null,
          status: 200,
        });
      }
      return queryOf({ data: [], error: null, status: 200 });
    });
    const kept = await GET();
    const body = await kept.json();
    expect(body.state.dailyGoalXp).toBe(80);
    expect(body.state.diagnosticCompletedAt).toBe(1111);
    expect(body.state.mistakeHistory).toEqual([savedSlip]);
    expect(body.storage).toBe("placement_sessions");
  });

  it("composes live rows onto the snapshot without stamping a new diagnostic time", async () => {
    mocks.isSupabaseConfigured.mockReturnValue(true);
    const from = vi.fn((table: string) => {
      if (table === "dm_node_mastery") {
        return queryOf({
          data: [
            {
              node_id: "place-value",
              status: "learning",
              mastery_score: 40,
              stability_days: 2,
              reps: 2,
              lapses: 1,
              last_reviewed_at: new Date(4000).toISOString(),
              due_at: new Date(5000).toISOString(),
              avg_response_ms: 1500,
              updated_at: new Date(4000).toISOString(),
            },
          ],
          error: null,
          status: 200,
        });
      }
      if (table === "dm_study_events") {
        return queryOf({
          data: [
            {
              event_id: "ev-live",
              node_id: "place-value",
              kind: "lesson",
              is_correct: false,
              response_ms: 1800,
              fluency: "slow",
              xp_earned: 0,
              created_at: new Date(5000).toISOString(),
            },
          ],
          error: null,
          status: 200,
        });
      }
      return queryOf({
        data: { id: "snap-1", result: snapshotState() },
        error: null,
        status: 200,
      });
    });
    mocks.createClient.mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: { id: "user-1" } } }) },
      from,
    });
    const { GET } = await loadRoute();
    const response = await GET();
    const body = await response.json();
    expect(body.storage).toBe("deltamu_tables");
    expect(body.state.dailyGoalXp).toBe(80);
    expect(body.state.diagnosticCompletedAt).toBe(1111);
    expect(body.state.mistakeHistory).toEqual([savedSlip]);
    expect(body.state.mastery["place-value"].status).toBe("learning");
    expect(body.state.mastery["place-value"].everMastered).toBe(true);
    expect(body.state.events.map((event: { id: string }) => event.id)).toEqual([
      "ev-live",
      "ev-snap",
    ]);
    expect(body.state.diagnosticCompletedAt).not.toBe(Date.now());
  });

  it("uses a clean shell when live rows exist and no snapshot does", async () => {
    mocks.isSupabaseConfigured.mockReturnValue(true);
    const from = vi.fn((table: string) => {
      if (table === "dm_node_mastery") {
        return queryOf({
          data: [
            {
              node_id: "place-value",
              status: "learning",
              mastery_score: 25,
              stability_days: 1,
              reps: 1,
              lapses: 0,
              last_reviewed_at: new Date(4000).toISOString(),
              due_at: null,
              avg_response_ms: null,
              updated_at: new Date(4000).toISOString(),
            },
          ],
          error: null,
          status: 200,
        });
      }
      if (table === "dm_study_events") {
        return queryOf({ data: [], error: null, status: 200 });
      }
      return queryOf({ data: null, error: null, status: 200 });
    });
    mocks.createClient.mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: { id: "user-1" } } }) },
      from,
    });
    const { GET } = await loadRoute();
    const body = await (await GET()).json();
    expect(body.state).toMatchObject({
      version: 1,
      dailyGoalXp: 50,
      diagnosticCompletedAt: null,
      mistakeHistory: [],
    });
    expect(body.state.updatedAt).toBe(4000);
  });
});

describe("POST /api/deltamu/sync", () => {
  it("rejects an oversized UTF-8 body before parsing or touching the database", async () => {
    mocks.isSupabaseConfigured.mockReturnValue(true);
    const raw = JSON.stringify({ note: "é".repeat(200_000) });
    expect(raw.length).toBeLessThanOrEqual(262_144);
    expect(Buffer.byteLength(raw, "utf8")).toBeGreaterThan(262_144);
    const { POST } = await loadRoute();
    const parse = vi.spyOn(JSON, "parse");
    const response = await POST(postRequest(raw));
    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({
      authenticated: false,
      synced: false,
      error: "Payload too large.",
    });
    expect(parse.mock.calls.some((call) => call[0] === raw)).toBe(false);
    expect(mocks.createClient).not.toHaveBeenCalled();
    parse.mockRestore();
  });

  it("returns 400 for invalid JSON and non-objects without database writes", async () => {
    mocks.isSupabaseConfigured.mockReturnValue(true);
    for (const raw of ["{", "null", "[]", "42", "true", "\"hello\""]) {
      const { POST } = await loadRoute();
      const response = await POST(postRequest(raw));
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({
        authenticated: false,
        synced: false,
        error: "Invalid sync payload.",
      });
    }
    expect(mocks.createClient).not.toHaveBeenCalled();
  });

  it("returns 200 when the payload is valid but the user is signed out", async () => {
    mocks.isSupabaseConfigured.mockReturnValue(true);
    const from = vi.fn();
    mocks.createClient.mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: null } }) },
      from,
    });
    const { POST } = await loadRoute();
    const response = await POST(postRequest("{}"));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ authenticated: false, synced: false });
    expect(from).not.toHaveBeenCalled();
  });

  it("returns 500 when auth or the snapshot write fails", async () => {
    mocks.isSupabaseConfigured.mockReturnValue(true);
    mocks.createClient.mockRejectedValue(new Error("auth down"));
    const { POST } = await loadRoute();
    const authFailure = await POST(postRequest("{}"));
    expect(authFailure.status).toBe(500);
    expect(await authFailure.json()).toEqual({
      authenticated: false,
      synced: false,
      error: "Unable to sync study state.",
    });

    const from = vi.fn((table: string) => {
      if (table === "dm_node_mastery" || table === "dm_study_events") {
        return queryOf({ data: null, error: { message: "missing" }, status: 404 });
      }
      return queryOf({
        data: { id: "snap-1", result: snapshotState() },
        error: { message: "write failed" },
        status: 500,
      });
    });
    mocks.createClient.mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: { id: "user-1" } } }) },
      from,
    });
    const writeFailure = await POST(postRequest(JSON.stringify({ state: snapshotState() })));
    expect(writeFailure.status).toBe(500);
    const writeBody = await writeFailure.json();
    expect(writeBody.error).toBe("Unable to sync study state.");
    expect(writeBody.error).not.toBe("Invalid sync payload.");
  });

  it("returns the merged snapshot, including a newer lower daily goal", async () => {
    mocks.isSupabaseConfigured.mockReturnValue(true);
    const from = vi.fn((table: string) => {
      if (table === "dm_node_mastery" || table === "dm_study_events") {
        return queryOf({ data: null, error: { message: "missing" }, status: 404 });
      }
      return queryOf({
        data: {
          id: "snap-1",
          result: snapshotState({ dailyGoalXp: 100, updatedAt: 2000 }),
        },
        error: null,
        status: 200,
      });
    });
    mocks.createClient.mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: { id: "user-1" } } }) },
      from,
    });
    const incoming = snapshotState({
      dailyGoalXp: 40,
      diagnosticCompletedAt: null,
      updatedAt: 9000,
      mastery: { "place-value": nodeMastery(9000, "learning") },
      events: [studyEvent("ev-new", 9000)],
      mistakeHistory: [{ ...savedSlip, count: 1, lastSeenAt: 9000 }],
    });
    const { POST } = await loadRoute();
    const response = await POST(
      postRequest(JSON.stringify({ state: incoming, replace: false })),
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toMatchObject({ authenticated: true, synced: true });
    expect(body.state.dailyGoalXp).toBe(40);
    expect(body.state.diagnosticCompletedAt).toBe(1111);
    expect(body.state.mistakeHistory[0]).toMatchObject({ count: 2, lastSeenAt: 9000 });
    expect(body.state.version).toBe(1);
  });

  it("merges repaired onto a stored count without dropping the repair", async () => {
    mocks.isSupabaseConfigured.mockReturnValue(true);
    const from = vi.fn((table: string) => {
      if (table === "dm_node_mastery" || table === "dm_study_events") {
        return queryOf({ data: null, error: { message: "missing" }, status: 404 });
      }
      return queryOf({
        data: { id: "snap-1", result: snapshotState() },
        error: null,
        status: 200,
      });
    });
    mocks.createClient.mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: { id: "user-1" } } }) },
      from,
    });
    const incoming = snapshotState({
      updatedAt: 2000,
      mistakeHistory: [{ ...savedSlip, count: 1, repaired: 1, lastSeenAt: 1600 }],
    });
    const { POST } = await loadRoute();
    const response = await POST(
      postRequest(JSON.stringify({ state: incoming, replace: false })),
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.state.version).toBe(1);
    expect(body.state.mistakeHistory).toHaveLength(1);
    expect(body.state.mistakeHistory[0]).toMatchObject({
      count: 2,
      repaired: 1,
      lastSeenAt: 1600,
      patternId: "tens-ones",
      nodeId: "place-value",
    });
  });

  it("honors replace by keeping the incoming snapshot instead of merging", async () => {
    mocks.isSupabaseConfigured.mockReturnValue(true);
    const from = vi.fn((table: string) => {
      if (table === "dm_node_mastery" || table === "dm_study_events") {
        return queryOf({ data: null, error: { message: "missing" }, status: 404 });
      }
      return queryOf({
        data: {
          id: "snap-1",
          result: snapshotState({ dailyGoalXp: 100, updatedAt: 9000 }),
        },
        error: null,
        status: 200,
      });
    });
    mocks.createClient.mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: { id: "user-1" } } }) },
      from,
    });
    const incoming = {
      version: 1,
      dailyGoalXp: 30,
      diagnosticCompletedAt: null,
      mastery: {},
      events: [],
      mistakeHistory: [
        {
          patternId: "fresh",
          nodeId: "place-value",
          diagnosis: "A fresh slip.",
          count: 1,
          lastSeenAt: 4000,
        },
      ],
      updatedAt: 4000,
    };
    const { POST } = await loadRoute();
    const response = await POST(
      postRequest(JSON.stringify({ state: incoming, replace: true })),
    );
    const body = await response.json();
    expect(body.state.dailyGoalXp).toBe(30);
    expect(body.state.diagnosticCompletedAt).toBeNull();
    expect(body.state.mistakeHistory).toEqual(incoming.mistakeHistory);
  });
});
