import { describe, expect, it } from "vitest";
import {
  DELTAMU_FLAGGED_PROBLEMS_KEY,
  clearFlaggedProblems,
  formatFlaggedProblemsJson,
  parseSeedFromProblemId,
  readFlaggedProblems,
  removeFlaggedProblem,
  sanitizeFlagNote,
  upsertFlaggedProblem,
  writeFlaggedProblems,
  type FlaggedProblemRecord,
  type FlaggedProblemsStorage,
  type UpsertFlaggedProblemInput,
} from "./flaggedProblems";

const STATE_KEY = "deltamu_state_v1";

function memoryStorage(initial?: Record<string, string>): FlaggedProblemsStorage & {
  getItem(key: string): string | null;
  snapshot(): Record<string, string>;
} {
  const map = new Map(Object.entries(initial ?? {}));
  return {
    getItem: (key) => (map.has(key) ? map.get(key)! : null),
    setItem: (key, value) => {
      map.set(key, String(value));
    },
    snapshot: () => Object.fromEntries(map),
  };
}

function sample(
  id: string,
  overrides: Partial<UpsertFlaggedProblemInput> = {},
): UpsertFlaggedProblemInput {
  return {
    id,
    nodeId: "place-value",
    patternId: "place-value-tens",
    seed: 36,
    difficulty: 1,
    prompt: "What is the value of the digit $4$ in $241$?",
    answer: "40",
    userAnswer: "",
    note: "",
    createdAt: 1,
    ...overrides,
  };
}

describe("parseSeedFromProblemId", () => {
  it("reads the base-36 suffix from both finishProblem id shapes", () => {
    const seed = 123456;
    const marked = `place-value-d1-${seed.toString(36)}`;
    const plain = `place-value-${seed.toString(36)}`;
    expect(parseSeedFromProblemId(marked, "place-value", 1)).toBe(seed);
    expect(parseSeedFromProblemId(plain, "place-value", null)).toBe(seed);
    expect(parseSeedFromProblemId(plain, "place-value")).toBe(seed);
    expect(parseSeedFromProblemId("place-value-0", "place-value")).toBe(0);
    expect(parseSeedFromProblemId("place-value-d2-K", "place-value", 2)).toBe(
      Number.parseInt("k", 36),
    );
  });

  it("tries the known difficulty, then -d[123]-, then a plain hyphen", () => {
    expect(parseSeedFromProblemId("n-d1-10", "n", 1)).toBe(Number.parseInt("10", 36));
    expect(parseSeedFromProblemId("n-d1-10", "n", 2)).toBe(Number.parseInt("10", 36));
    expect(parseSeedFromProblemId("n-d1-10", "n", null)).toBe(Number.parseInt("10", 36));
    expect(parseSeedFromProblemId("n-10", "n", 2)).toBe(Number.parseInt("10", 36));
    expect(parseSeedFromProblemId("place-value-d3-ab", "place-value", 1)).toBe(
      Number.parseInt("ab", 36),
    );
  });

  it("returns null for a bad suffix, a mismatched node, or an unsafe integer", () => {
    expect(parseSeedFromProblemId("n-d1-", "n", 1)).toBeNull();
    expect(parseSeedFromProblemId("n-", "n")).toBeNull();
    expect(parseSeedFromProblemId("n-d1-12-3", "n", 1)).toBeNull();
    expect(parseSeedFromProblemId("n-d1-zz_1", "n", 1)).toBeNull();
    expect(parseSeedFromProblemId("other-d1-10", "n", 1)).toBeNull();
    expect(parseSeedFromProblemId("", "n", 1)).toBeNull();
    expect(parseSeedFromProblemId("n-d1-a", "", 1)).toBeNull();
    expect(parseSeedFromProblemId(`n-d1-${"z".repeat(32)}`, "n", 1)).toBeNull();
  });
});

describe("flagged problem storage", () => {
  it("returns an empty list during SSR and when storage is missing or blocked", () => {
    expect(typeof window).toBe("undefined");
    expect(readFlaggedProblems()).toEqual([]);
    expect(readFlaggedProblems(null)).toEqual([]);
    const blocked: FlaggedProblemsStorage = {
      getItem() {
        throw new Error("blocked");
      },
      setItem() {
        throw new Error("blocked");
      },
    };
    expect(readFlaggedProblems(blocked)).toEqual([]);
    expect(() => writeFlaggedProblems([sample("a")], blocked)).not.toThrow();
    expect(() => upsertFlaggedProblem(sample("a"), blocked)).not.toThrow();
    expect(upsertFlaggedProblem(sample("a"), blocked)).toHaveLength(1);
    expect(() => removeFlaggedProblem("a", blocked)).not.toThrow();
    expect(clearFlaggedProblems(blocked)).toEqual([]);
  });

  it("round-trips a record and drops corrupt JSON", () => {
    const storage = memoryStorage();
    const saved = upsertFlaggedProblem(sample("a", { note: "looks off", userAnswer: "4" }), storage);
    expect(readFlaggedProblems(storage)).toEqual(saved);
    expect(JSON.parse(storage.getItem(DELTAMU_FLAGGED_PROBLEMS_KEY) ?? "null")).toEqual(saved);

    storage.setItem(DELTAMU_FLAGGED_PROBLEMS_KEY, "{");
    expect(readFlaggedProblems(storage)).toEqual([]);
    storage.setItem(DELTAMU_FLAGGED_PROBLEMS_KEY, "null");
    expect(readFlaggedProblems(storage)).toEqual([]);
    storage.setItem(DELTAMU_FLAGGED_PROBLEMS_KEY, "");
    expect(readFlaggedProblems(storage)).toEqual([]);
  });

  it("drops invalid rows and keeps valid ones", () => {
    const storage = memoryStorage();
    const ok = sample("ok", { note: "kept" });
    storage.setItem(
      DELTAMU_FLAGGED_PROBLEMS_KEY,
      JSON.stringify([
        { bogus: true },
        ok,
        { ...sample("bad-seed"), seed: -3 },
        { ...sample("bad-fraction"), seed: 1.5 },
        { ...sample("bad-difficulty"), difficulty: 9 },
        { ...sample("bad-id"), id: "" },
        { ...sample("bad-note"), note: 4 },
        null,
        "x",
      ]),
    );
    expect(readFlaggedProblems(storage).map((item) => item.id)).toEqual(["ok"]);
  });

  it("dedupes by id, refreshes userAnswer and createdAt, and keeps an existing note", () => {
    const storage = memoryStorage();
    upsertFlaggedProblem(
      sample("a", { note: "keep me", userAnswer: "1", createdAt: 10 }),
      storage,
    );
    upsertFlaggedProblem(sample("b", { note: "", userAnswer: "", createdAt: 20 }), storage);
    const next = upsertFlaggedProblem(
      sample("a", {
        note: "   \n  ",
        userAnswer: "9",
        createdAt: 30,
        prompt: "updated prompt",
      }),
      storage,
    );
    expect(next.map((item) => item.id)).toEqual(["a", "b"]);
    expect(next[0]).toMatchObject({
      note: "keep me",
      userAnswer: "9",
      createdAt: 30,
      prompt: "updated prompt",
    });

    const replaced = upsertFlaggedProblem(
      sample("a", { note: "fresh note", userAnswer: "8", createdAt: 40 }),
      storage,
    );
    expect(replaced[0]?.note).toBe("fresh note");
    expect(replaced[0]?.userAnswer).toBe("8");

    const cleared = upsertFlaggedProblem(
      sample("a", { note: "", userAnswer: "7", createdAt: 50, overwriteNote: true }),
      storage,
    );
    expect(cleared[0]?.note).toBe("");
    expect(cleared[0]?.userAnswer).toBe("7");
    expect(cleared[0]?.createdAt).toBe(50);
  });

  it("caps the list at 40 with the newest entry first", () => {
    const storage = memoryStorage();
    for (let index = 0; index < 41; index += 1) {
      upsertFlaggedProblem(sample(`id-${index}`, { createdAt: index }), storage);
    }
    const items = readFlaggedProblems(storage);
    expect(items).toHaveLength(40);
    expect(items[0]?.id).toBe("id-40");
    expect(items[39]?.id).toBe("id-1");
    expect(items.some((item) => item.id === "id-0")).toBe(false);

    const moved = upsertFlaggedProblem(
      sample("id-1", { createdAt: 100, userAnswer: "moved" }),
      storage,
    );
    expect(moved).toHaveLength(40);
    expect(moved[0]?.id).toBe("id-1");
    expect(moved[0]?.userAnswer).toBe("moved");
  });

  it("collapses newlines and clamps notes to 160 characters", () => {
    const messy = `  hello\n\nworld\t${"z".repeat(200)}  `;
    const clamped = sanitizeFlagNote(messy);
    expect(sanitizeFlagNote("a \n\n \t b")).toBe("a b");
    expect(clamped.includes("\n")).toBe(false);
    expect(clamped.length).toBe(160);
    expect(clamped.startsWith("hello world")).toBe(true);

    const storage = memoryStorage();
    const [saved] = upsertFlaggedProblem(sample("n", { note: messy }), storage);
    expect(saved?.note).toBe(clamped);

    storage.setItem(
      DELTAMU_FLAGGED_PROBLEMS_KEY,
      JSON.stringify([sample("n", { note: messy })]),
    );
    expect(readFlaggedProblems(storage)[0]?.note).toBe(clamped);
  });

  it("stores null patternId and seed", () => {
    const storage = memoryStorage();
    const [saved] = upsertFlaggedProblem(
      sample("n", { patternId: null, seed: null, difficulty: null }),
      storage,
    );
    expect(saved).toMatchObject({ patternId: null, seed: null, difficulty: null });
    const record: FlaggedProblemRecord | undefined = readFlaggedProblems(storage)[0];
    expect(record).toEqual(saved);
  });

  it("removes one id and clears the list", () => {
    const storage = memoryStorage();
    upsertFlaggedProblem(sample("a", { createdAt: 1 }), storage);
    upsertFlaggedProblem(sample("b", { createdAt: 2 }), storage);
    expect(removeFlaggedProblem("a", storage).map((item) => item.id)).toEqual(["b"]);
    expect(readFlaggedProblems(storage).map((item) => item.id)).toEqual(["b"]);
    expect(removeFlaggedProblem("missing", storage).map((item) => item.id)).toEqual(["b"]);
    expect(clearFlaggedProblems(storage)).toEqual([]);
    expect(storage.getItem(DELTAMU_FLAGGED_PROBLEMS_KEY)).toBe("[]");
    expect(readFlaggedProblems(storage)).toEqual([]);
  });

  it("pretty-prints JSON and leaves deltamu_state_v1 untouched", () => {
    const state = "{\"version\":1,\"mastery\":{}}";
    const storage = memoryStorage({ [STATE_KEY]: state });
    const saved = upsertFlaggedProblem(sample("a", { note: "odd prompt" }), storage);
    expect(storage.getItem(STATE_KEY)).toBe(state);
    expect(formatFlaggedProblemsJson(saved)).toBe(JSON.stringify(saved, null, 2));
    expect(formatFlaggedProblemsJson(saved)).toContain("\n");
    removeFlaggedProblem("missing", storage);
    clearFlaggedProblems(storage);
    expect(storage.getItem(STATE_KEY)).toBe(state);
    expect(storage.snapshot()[STATE_KEY]).toBe(state);
  });
});
