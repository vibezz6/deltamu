import { describe, expect, it } from "vitest";
import {
  preferDueReview,
  resolveContinue,
  resolveLocalContinue,
} from "@/features/dashboard/resolveContinue";

const catalog = [
  { id: "l1", slug: "integers-absolute-value", title: "Integers & Absolute Value" },
  { id: "l2", slug: "fractions-basics", title: "Fractions" },
  { id: "l3", slug: "percents-ratios", title: "Percents" },
];

const lessons = new Map(
  catalog.map((lesson) => [
    lesson.id,
    { slug: lesson.slug, title: lesson.title, topicId: "t1" },
  ]),
);

describe("resolveContinue", () => {
  it("resumes the most recently touched started lesson", () => {
    const target = resolveContinue(
      [
        {
          lesson_id: "l1",
          status: "started",
          time_spent_seconds: 10,
          updated_at: "2026-08-01T00:00:00Z",
        },
        {
          lesson_id: "l2",
          status: "started",
          time_spent_seconds: 10,
          updated_at: "2026-08-10T00:00:00Z",
        },
      ],
      lessons,
      catalog,
    );
    expect(target.href).toBe("/learn/fractions-basics");
    expect(target.kind).toBe("resume");
  });

  it("continues the next unfinished lesson after a completion", () => {
    const target = resolveContinue(
      [
        {
          lesson_id: "l1",
          status: "completed",
          time_spent_seconds: 60,
          updated_at: "2026-08-01T00:00:00Z",
        },
      ],
      lessons,
      catalog,
    );
    expect(target.href).toBe("/learn/fractions-basics");
    expect(target.kind).toBe("next");
  });

  it("starts the first catalog lesson on a clean slate", () => {
    const target = resolveContinue([], lessons, catalog);
    expect(target.href).toBe("/learn/integers-absolute-value");
    expect(target.kind).toBe("start");
  });

  it("never points at the catalog when a concrete lesson exists", () => {
    const target = resolveContinue([], lessons, catalog);
    expect(target.href.startsWith("/learn/")).toBe(true);
    expect(target.href).not.toBe("/learn");
  });

  it("points at lessons when every catalog lesson is done", () => {
    const target = resolveContinue(
      catalog.map((lesson) => ({
        lesson_id: lesson.id,
        status: "completed",
        time_spent_seconds: 60,
        updated_at: "2026-08-01T00:00:00Z",
      })),
      lessons,
      catalog,
    );
    expect(target.href).toBe("/learn");
    expect(target.href).not.toBe("/plan");
  });
});

describe("resolveLocalContinue", () => {
  const playable = catalog.map(({ slug, title }) => ({ slug, title }));

  it("resumes an unfinished last lesson", () => {
    const target = resolveLocalContinue(playable, {
      completed: [],
      lastSlug: "fractions-basics",
    });
    expect(target.href).toBe("/learn/fractions-basics");
    expect(target.kind).toBe("resume");
  });

  it("continues the next sample after a completion", () => {
    const target = resolveLocalContinue(playable, {
      completed: ["integers-absolute-value"],
      lastSlug: "integers-absolute-value",
    });
    expect(target.href).toBe("/learn/fractions-basics");
    expect(target.kind).toBe("next");
  });

  it("does not send an English finish into Math", () => {
    const mixed = [
      { slug: "english-sounds-spanish-misses", title: "Sounds" },
      { slug: "english-cognates-you-know", title: "Cognates" },
      { slug: "integers-absolute-value", title: "Integers" },
    ];
    const target = resolveLocalContinue(mixed, {
      completed: ["english-sounds-spanish-misses"],
      lastSlug: "english-sounds-spanish-misses",
    });
    expect(target.href).toBe("/learn/english-cognates-you-know");
  });

  it("starts the first sample on a clean slate", () => {
    const target = resolveLocalContinue(playable, { completed: [], lastSlug: null });
    expect(target.href).toBe("/learn/integers-absolute-value");
    expect(target.kind).toBe("start");
  });

  it("starts Size the book on a clean slate when those slugs exist", () => {
    const withTrack = [
      { slug: "english-sounds-spanish-misses", title: "Sounds" },
      { slug: "points-times-value", title: "Points × dollars" },
      { slug: "size-from-risk", title: "How many nanos" },
      { slug: "integers-absolute-value", title: "Integers" },
    ];
    const target = resolveLocalContinue(withTrack, { completed: [], lastSlug: null });
    expect(target.href).toBe("/learn/points-times-value");
    expect(target.context).toBe("Size the book");
  });

  it("points at the catalog when every sample is done", () => {
    const target = resolveLocalContinue(playable, {
      completed: playable.map((lesson) => lesson.slug),
      lastSlug: playable[playable.length - 1]?.slug ?? null,
    });
    expect(target.href).toBe("/learn");
    expect(target.kind).toBe("next");
  });
});

describe("resolveContinue — subject scope", () => {
  const mixed = [
    { id: "e1", slug: "english-sounds-spanish-misses", title: "Sounds Spanish does not have" },
    { id: "e2", slug: "english-cognates-you-know", title: "Words you already know" },
    { id: "m1", slug: "integers-absolute-value", title: "Integers & Absolute Value" },
    { id: "m2", slug: "number-line-negatives", title: "Number Line" },
  ];
  const mixedLessons = new Map(
    mixed.map((lesson) => [
      lesson.id,
      { slug: lesson.slug, title: lesson.title, topicId: "t" },
    ]),
  );

  it("does not send an English finish into Math", () => {
    const target = resolveContinue(
      [
        {
          lesson_id: "e1",
          status: "completed",
          time_spent_seconds: 60,
          updated_at: "2026-08-19T00:00:00Z",
        },
      ],
      mixedLessons,
      mixed,
    );
    expect(target.href).toBe("/learn/english-cognates-you-know");
    expect(target.href).not.toBe("/learn/integers-absolute-value");
  });

  it("stays in Math after a Math finish", () => {
    const target = resolveContinue(
      [
        {
          lesson_id: "m1",
          status: "completed",
          time_spent_seconds: 60,
          updated_at: "2026-08-19T00:00:00Z",
        },
      ],
      mixedLessons,
      mixed,
    );
    expect(target.href).toBe("/learn/number-line-negatives");
  });

  it("starts Math on a clean slate when Size the book slugs are absent", () => {
    const target = resolveContinue([], mixedLessons, mixed);
    expect(target.href).toBe("/learn/integers-absolute-value");
    expect(target.kind).toBe("start");
  });

  it("starts Size the book on a clean slate when those slugs exist", () => {
    const catalog = [
      { id: "e1", slug: "english-sounds-spanish-misses", title: "Sounds Spanish does not have" },
      { id: "s1", slug: "points-times-value", title: "Points × dollars" },
      { id: "s2", slug: "size-from-risk", title: "How many nanos" },
      { id: "m1", slug: "integers-absolute-value", title: "Integers & Absolute Value" },
    ];
    const lessons = new Map(
      catalog.map((lesson) => [lesson.id, { slug: lesson.slug, title: lesson.title, topicId: "t" }]),
    );
    const target = resolveContinue([], lessons, catalog);
    expect(target.href).toBe("/learn/points-times-value");
    expect(target.label).toBe("Points × dollars");
    expect(target.context).toBe("Size the book");
    expect(target.kind).toBe("start");
  });

  it("shortens mashed bilingual Continue titles", () => {
    const catalog = [
      {
        id: "e1",
        slug: "english-nouns-names",
        title: "1 · Nouns / Sustantivos — names you can say",
      },
    ];
    const lessons = new Map(
      catalog.map((lesson) => [lesson.id, { slug: lesson.slug, title: lesson.title, topicId: "t" }]),
    );
    const target = resolveContinue([], lessons, catalog);
    expect(target.href).toBe("/learn/english-nouns-names");
    expect(target.label).toBe("Nouns");
    expect(target.label).not.toMatch(/Sustantivos/);
  });
});

describe("preferDueReview", () => {
  const lesson = {
    href: "/learn/integers-absolute-value",
    label: "Integers",
    context: "Begin with the basics",
    kind: "start" as const,
  };

  it("leaves the lesson target when nothing is due", () => {
    expect(preferDueReview(0, lesson)).toEqual(lesson);
  });

  it("points Continue at review when something is due", () => {
    expect(preferDueReview(1, lesson)).toEqual({
      href: "/review",
      label: "1 thing to revisit",
      context: "Due now",
      kind: "review",
    });
    expect(preferDueReview(3, lesson)?.label).toBe("3 things to revisit");
  });
});
