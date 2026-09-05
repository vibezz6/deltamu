import { describe, expect, it } from "vitest";
import {
  DEFAULT_ENGLISH_TOPICS,
  DEFAULT_MATH_TOPICS,
  SIZE_THE_BOOK_SLUGS,
  sliceCatalogForContinue,
} from "@/lib/plan/topics";
import { compileQueue } from "@/features/stem/desk/compileQueue";
import { nextPlayableLesson } from "@/lib/plan/nextLesson";
import {
  GENERATED_LESSONS,
  GENERATED_MIGRATIONS,
  GENERATED_SUBJECTS,
  GENERATED_TOPICS,
} from "@/features/stem/catalog.generated";
import {
  getGeneratedLessonBySlug,
  getOfflineCatalog,
  getPlayableLessonBySlug,
  getPlayableLessons,
  HAND_AUTHORED_SAMPLE_SLUGS,
} from "@/features/stem/catalog";
import { ENGLISH_SAMPLE_SLUGS, getSampleLessonBySlug } from "@/features/stem/sampleLessons";

describe("offline catalog", () => {
  it("snapshots math and English as two active subjects", () => {
    expect(GENERATED_SUBJECTS.map((subject) => subject.slug)).toEqual(["english", "math"]);
    const mathTopicIds = new Set(
      GENERATED_TOPICS.filter((topic) => {
        const subject = GENERATED_SUBJECTS.find((row) => row.id === topic.subject_id);
        return subject?.slug === "math";
      }).map((topic) => topic.id),
    );
    const mathSlugs = GENERATED_LESSONS.filter((lesson) => mathTopicIds.has(lesson.topic_id)).map(
      (lesson) => lesson.slug,
    );
    const topicSlugs = DEFAULT_MATH_TOPICS.flatMap((topic) => topic.lessons);
    for (const slug of mathSlugs) {
      expect(topicSlugs).toContain(slug);
    }
    expect(topicSlugs).toHaveLength(90);
    expect(GENERATED_MIGRATIONS).toContain("0038_size_the_book.sql");
    expect(GENERATED_MIGRATIONS).toContain("0039_size_the_book_system.sql");
    expect(GENERATED_MIGRATIONS).toContain("0040_free_time_tracks.sql");
    expect(topicSlugs).toEqual(expect.arrayContaining([...SIZE_THE_BOOK_SLUGS]));

    const english = getOfflineCatalog().subjects.find((row) => row.subject.slug === "english");
    expect(english?.topics.flatMap((topic) => topic.lessons.map((l) => l.slug))).toEqual(
      DEFAULT_ENGLISH_TOPICS.flatMap((topic) => topic.lessons),
    );
  });

  it("lets the four hand-authored math samples win on their slugs", () => {
    expect(HAND_AUTHORED_SAMPLE_SLUGS).toEqual([
      "integers-absolute-value",
      "number-line-negatives",
      "fraction-operations",
      "percents-ratios",
    ]);
    for (const slug of HAND_AUTHORED_SAMPLE_SLUGS) {
      const sample = getSampleLessonBySlug(slug);
      const playable = getPlayableLessonBySlug(slug);
      expect(sample).not.toBeNull();
      expect(playable).toBe(sample);
      expect(playable?.id.startsWith("stem-math-")).toBe(true);
    }
  });

  it("lets the four English samples win on their slugs", () => {
    expect([...ENGLISH_SAMPLE_SLUGS]).toEqual(
      DEFAULT_ENGLISH_TOPICS.flatMap((topic) => topic.lessons),
    );
    for (const slug of ENGLISH_SAMPLE_SLUGS) {
      const sample = getSampleLessonBySlug(slug);
      const playable = getPlayableLessonBySlug(slug);
      expect(sample).not.toBeNull();
      expect(playable).toBe(sample);
      expect(playable?.focus).toBe("english");
    }
  });

  it("plays every other published authored lesson from the snapshot", () => {
    const playable = getPlayableLessons();
    const playableSlugs = playable.map((lesson) => lesson.slug);
    for (const lesson of GENERATED_LESSONS) {
      expect(playableSlugs).toContain(lesson.slug);
    }
    for (const slug of SIZE_THE_BOOK_SLUGS) {
      expect(playableSlugs).toContain(slug);
    }
    const factors = getPlayableLessonBySlug("factors-multiples");
    expect(factors).not.toBeNull();
    expect(factors?.id).toBe(getGeneratedLessonBySlug("factors-multiples")?.id);
    expect(factors?.title).toMatch(/factors/i);
    expect(factors?.quiz.length).toBeGreaterThan(0);
    expect(factors?.tryIt.length).toBeGreaterThan(0);
  });

  it("walks Next inside one subject", () => {
    const playable = getPlayableLessons();
    const math = sliceCatalogForContinue(playable, "integers-absolute-value");
    const english = sliceCatalogForContinue(playable, "english-i-am");
    expect(nextPlayableLesson("integers-absolute-value", math, math)?.slug).toBe(
      "multiply-divide-integers",
    );
    expect(nextPlayableLesson("english-i-am", english, english)?.slug).toBe("english-you-are");
    expect(nextPlayableLesson("english-this-that", english, english)?.slug).toBe(
      "english-numbers-1-10",
    );
    expect(nextPlayableLesson("english-do-support", english, english)?.slug).toBe(
      "english-we-they-are",
    );
    expect(nextPlayableLesson("english-was-were", english, english)?.slug).toBe(
      "english-present-continuous",
    );
    expect(nextPlayableLesson("english-in-on-at", english, english)).toBeNull();
    expect(nextPlayableLesson("english-sounds-spanish-misses", english, english)?.slug).toBe(
      "english-cognates-you-know",
    );
  });

  it("starts Size the book on a clean Continue walk", () => {
    const playable = getPlayableLessons();
    expect(sliceCatalogForContinue(playable, null).map((lesson) => lesson.slug)).toEqual([
      ...SIZE_THE_BOOK_SLUGS,
    ]);
  });

  it("lists Size the book in the unsigned math catalog", () => {
    const math = getOfflineCatalog().subjects.find((row) => row.subject.slug === "math");
    const slugs = math?.topics.flatMap((topic) => topic.lessons.map((lesson) => lesson.slug)) ?? [];
    for (const slug of SIZE_THE_BOOK_SLUGS) {
      expect(slugs).toContain(slug);
    }
  });

  it("rewrites percent-change item 0 to $30 of $4000", () => {
    const lesson = getPlayableLessonBySlug("percent-change");
    expect(lesson).not.toBeNull();
    const queue = compileQueue(lesson!);
    const attempt = queue.find((item) => item.kind === "attempt");
    const check = queue.find((item) => item.kind === "check");
    expect(attempt?.kind).toBe("attempt");
    if (attempt?.kind !== "attempt") throw new Error("expected attempt");
    const prompt = typeof attempt.item === "string" ? attempt.item : attempt.item.prompt;
    expect(prompt).toMatch(/\$30/);
    expect(prompt).toMatch(/\$4000/);
    expect(check?.kind).toBe("check");
    if (check?.kind !== "check") throw new Error("expected check");
    expect(check.quiz.q).toMatch(/\$30/);
    expect(check.quiz.options[check.quiz.correct]).toBe("0.75%");
  });

  it("rewrites percents-ratios item 0 to $30 of $4000", () => {
    const lesson = getPlayableLessonBySlug("percents-ratios");
    expect(lesson).not.toBeNull();
    const queue = compileQueue(lesson!);
    const attempt = queue.find((item) => item.kind === "attempt");
    const check = queue.find((item) => item.kind === "check");
    expect(attempt?.kind).toBe("attempt");
    if (attempt?.kind !== "attempt") throw new Error("expected attempt");
    const prompt = typeof attempt.item === "string" ? attempt.item : attempt.item.prompt;
    expect(prompt).toMatch(/\$30/);
    expect(prompt).toMatch(/\$4000/);
    expect(check?.kind).toBe("check");
    if (check?.kind !== "check") throw new Error("expected check");
    expect(check.quiz.options[check.quiz.correct]).toMatch(/0\.75%/);
  });

  it("walks Next along Size the book", () => {
    const playable = getPlayableLessons();
    const track = sliceCatalogForContinue(playable, "points-times-value");
    expect(nextPlayableLesson("points-times-value", track, playable)?.slug).toBe("legal-tick");
    expect(nextPlayableLesson("legal-tick", track, playable)?.slug).toBe("size-from-risk");
    expect(nextPlayableLesson("fees-round-trip", track, playable)?.slug).toBe("expected-value");
    expect(nextPlayableLesson("expected-value", track, playable)?.slug).toBe("ticket-go");
    expect(nextPlayableLesson("ticket-go", track, playable)?.slug).toBe("nes-heavier");
    expect(nextPlayableLesson("win-one-lose-two", track, playable)).toBeNull();
  });
});
