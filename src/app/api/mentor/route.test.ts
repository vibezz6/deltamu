import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MENTOR_QUESTION_MAX } from "@/features/deltamu/mentorEngine";

const originalKey = process.env.AI_GATEWAY_API_KEY;

function post(body: unknown) {
  return import("./route").then(({ POST }) =>
    POST(
      new Request("http://127.0.0.1/api/mentor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    ),
  );
}

beforeEach(() => {
  delete process.env.AI_GATEWAY_API_KEY;
  vi.unstubAllGlobals();
});

afterEach(() => {
  if (originalKey === undefined) delete process.env.AI_GATEWAY_API_KEY;
  else process.env.AI_GATEWAY_API_KEY = originalKey;
  vi.unstubAllGlobals();
});

describe("POST /api/mentor", () => {
  it("rejects a missing, blank, or non-JSON question", async () => {
    const missing = await post({});
    expect(missing.status).toBe(400);
    expect(await missing.json()).toMatchObject({ ok: false });

    const blank = await post({ question: "   " });
    expect(blank.status).toBe(400);

    const { POST } = await import("./route");
    const broken = await POST(
      new Request("http://127.0.0.1/api/mentor", {
        method: "POST",
        body: "not-json",
      }),
    );
    expect(broken.status).toBe(400);
  });

  it("answers from the graph and caps a long question", async () => {
    const response = await post({
      question: `Explain place value ${"extra ".repeat(400)}`,
    });
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.ok).toBe(true);
    expect(body.mode).toBe("deterministic");
    expect(body.citedNodes[0]?.id).toBe("place-value");
    expect(body.reply.includes("$")).toBe(false);
    expect(`Explain place value ${"extra ".repeat(400)}`.trim().length).toBeGreaterThan(
      MENTOR_QUESTION_MAX,
    );
  });

  it("falls back to the deterministic reply when the gateway fails", async () => {
    process.env.AI_GATEWAY_API_KEY = "test-key";
    const fetchMock = vi.fn().mockRejectedValue(new Error("offline"));
    vi.stubGlobal("fetch", fetchMock);

    const response = await post({ question: "Explain place value" });
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.mode).toBe("deterministic");
    expect(body.citedNodes[0]?.id).toBe("place-value");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("uses a safe gateway rewrite and ignores TeX-bearing output", async () => {
    process.env.AI_GATEWAY_API_KEY = "test-key";
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [{ message: { content: "Place value is the size a digit gets from its column." } }],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [{ message: { content: "Broken $10$" } }],
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    const enhanced = await (await post({ question: "Explain place value" })).json();
    expect(enhanced.mode).toBe("gateway");
    expect(enhanced.reply).toBe("Place value is the size a digit gets from its column.");
    expect(enhanced.citedNodes[0]?.id).toBe("place-value");

    const rejected = await (await post({ question: "Explain place value" })).json();
    expect(rejected.mode).toBe("deterministic");
    expect(rejected.reply.includes("$")).toBe(false);
  });

  it("accepts mentorMode and pinnedNodeId without putting dollars in the reply", async () => {
    const response = await post({
      question: "Explain place value",
      mentorMode: "quiz",
      pinnedNodeId: "quadratic-formula",
    });
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.ok).toBe(true);
    expect(body.mode).toBe("deterministic");
    expect(body.mentorMode).toBe("quiz");
    expect(body.citedNodes[0]?.id).toBe("quadratic-formula");
    expect(typeof body.formula).toBe("string");
    expect(body.formula.includes("$")).toBe(false);
    expect(Array.isArray(body.derivationSteps)).toBe(true);
    expect(body.reply.includes("$")).toBe(false);
    for (const step of body.derivationSteps as string[]) {
      expect(step.includes("$")).toBe(false);
    }

    const ignored = await (await post({
      question: "Explain place value",
      mentorMode: "freeform",
      pinnedNodeId: "not-a-node",
    })).json();
    expect(ignored.citedNodes[0]?.id).toBe("place-value");
    expect(ignored.mentorMode).toBeUndefined();
    expect(ignored.reply.includes("$")).toBe(false);
  });
});
