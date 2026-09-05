import type { LessonWithProblems } from "@/lib/content/queries";
import {
  GENERATED_LESSONS,
  GENERATED_SUBJECTS,
  GENERATED_TOPICS,
  type GeneratedLesson,
} from "@/features/stem/catalog.generated";
import { dbLessonToPureLesson } from "@/features/stem/dbLesson";
import {
  getSampleLessonBySlug,
  type PureLesson,
} from "@/features/stem/sampleLessons";
import { DEFAULT_ENGLISH_TOPICS } from "@/lib/plan/topics";
import { SIZE_THE_BOOK_LESSONS } from "@/features/stem/sizeTheBook";
import { ADULT_MONEY_LESSONS } from "@/features/stem/adultMoney";
import { ODDS_LIFE_LESSONS } from "@/features/stem/oddsLife";
import { LIFE_MATH_LESSONS } from "@/features/stem/lifeMath";
import { ENGLISH_MORE_LESSONS } from "@/features/stem/sampleEnglishMore";

const BUNDLED_EXTRAS: PureLesson[] = [
  ...SIZE_THE_BOOK_LESSONS,
  ...ADULT_MONEY_LESSONS,
  ...ODDS_LIFE_LESSONS,
  ...LIFE_MATH_LESSONS,
  ...ENGLISH_MORE_LESSONS,
];

export interface CatalogListLesson {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  est_minutes: number | null;
}

export interface CatalogListTopic {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  lessons: CatalogListLesson[];
}

export interface CatalogListSubject {
  id: string;
  slug: string;
  title: string;
  description: string | null;
}

const SAMPLE_SLUGS = [
  "integers-absolute-value",
  "number-line-negatives",
  "fraction-operations",
  "percents-ratios",
] as const;

export const HAND_AUTHORED_SAMPLE_SLUGS: readonly string[] = SAMPLE_SLUGS;

function asDbLesson(row: GeneratedLesson): LessonWithProblems {
  return row as LessonWithProblems;
}

export function getGeneratedLessonBySlug(slug: string): GeneratedLesson | null {
  return GENERATED_LESSONS.find((lesson) => lesson.slug === slug) ?? null;
}

/** Sample wins on its slug; otherwise the generated authored row, or null. */
export function getPlayableLessonBySlug(slug: string): PureLesson | null {
  const sample = getSampleLessonBySlug(slug);
  if (sample) return sample;
  const row = getGeneratedLessonBySlug(slug);
  if (!row) return null;
  const pure = dbLessonToPureLesson(asDbLesson(row));
  if (!pure) return null;
  return pure.slug === "percent-change" ? patchPercentChange(pure) : pure;
}

function patchPercentChange(lesson: PureLesson): PureLesson {
  const tryIt = [...lesson.tryIt];
  tryIt[0] = {
    prompt: "You risk $30 on a $4000 book. What percent of the book? Name the whole.",
    solution: "0.75% of the account",
    explanation: "30/4000 = 0.75%. The whole is the book, not the sale price of a phone.",
  };
  const quiz = [...lesson.quiz];
  if (quiz[0]) {
    quiz[0] = {
      ...quiz[0],
      q: "A $30 risk on $4000 is what percent of the book?",
      options: ["0.75%", "30%", "2%", "15%"],
      correct: 0,
      explain: "30/4000 = 0.0075 = 0.75%. The whole is the account.",
    };
  }
  return { ...lesson, tryIt, quiz };
}

function buildPlayableLessons(): PureLesson[] {
  const out: PureLesson[] = [];
  const seen = new Set<string>();
  for (const row of GENERATED_LESSONS) {
    const sample = getSampleLessonBySlug(row.slug);
    if (sample) {
      out.push(sample);
      seen.add(sample.slug);
      continue;
    }
    const pure = dbLessonToPureLesson(asDbLesson(row));
    if (pure) {
      out.push(pure.slug === "percent-change" ? patchPercentChange(pure) : pure);
      seen.add(pure.slug);
    }
  }
  for (const lesson of BUNDLED_EXTRAS) {
    if (!seen.has(lesson.slug)) {
      out.push(lesson);
      seen.add(lesson.slug);
    }
  }
  return out;
}

const PLAYABLE_LESSONS = buildPlayableLessons();

/** Seed order. The four hand-authored samples replace their generated rows. */
export function getPlayableLessons(): PureLesson[] {
  return PLAYABLE_LESSONS;
}

/** Published seeded catalog for unsigned `/learn`, grouped by subject then topic. */
export function getOfflineCatalog(): {
  subjects: Array<{ subject: CatalogListSubject; topics: CatalogListTopic[] }>;
} {
  const byTopic = new Map<string, CatalogListLesson[]>();
  for (const lesson of GENERATED_LESSONS) {
    const sample = getSampleLessonBySlug(lesson.slug);
    const list = byTopic.get(lesson.topic_id) ?? [];
    list.push({
      id: lesson.id,
      slug: lesson.slug,
      title: sample?.title ?? lesson.title,
      summary: lesson.summary,
      est_minutes: lesson.est_minutes,
    });
    byTopic.set(lesson.topic_id, list);
  }

  return {
    subjects: GENERATED_SUBJECTS.map((subject) => ({
      subject: {
        id: subject.id,
        slug: subject.slug,
        title: subject.title,
        description: subject.description,
      },
      topics: attachOfflineTopics(subject, GENERATED_TOPICS.filter((topic) => topic.subject_id === subject.id).map((topic) => {
        const lessons = [...(byTopic.get(topic.id) ?? [])];
        const extra =
          topic.slug === "percents"
            ? [
                ...SIZE_THE_BOOK_LESSONS.filter((l) => l.slug !== "expected-value"),
                ...ADULT_MONEY_LESSONS,
              ]
            : topic.slug === "data-statistics"
              ? [
                  ...SIZE_THE_BOOK_LESSONS.filter((l) => l.slug === "expected-value"),
                  ...ODDS_LIFE_LESSONS,
                ]
              : topic.slug === "number-sense"
                ? LIFE_MATH_LESSONS
                : [];
        for (const lesson of extra) {
          if (!lessons.some((row) => row.slug === lesson.slug)) {
            lessons.push({
              id: lesson.id,
              slug: lesson.slug,
              title: lesson.title,
              summary: lesson.hook,
              est_minutes: 8,
            });
          }
        }
        return {
          id: topic.id,
          slug: topic.slug,
          title: topic.title,
          description: topic.description,
          lessons,
        };
      })),
    })),
  };
}

function asListLesson(lesson: PureLesson): CatalogListLesson {
  return {
    id: lesson.id,
    slug: lesson.slug,
    title: lesson.title,
    summary: lesson.hook,
    est_minutes: 8,
  };
}

function attachOfflineTopics(
  subject: { slug: string },
  topics: CatalogListTopic[],
): CatalogListTopic[] {
  if (subject.slug !== "english") return topics;
  const have = new Set(topics.map((topic) => topic.slug));
  const extra = DEFAULT_ENGLISH_TOPICS.filter((topic) => !have.has(topic.slug)).map((topic) => ({
    id: `offline-${topic.slug}`,
    slug: topic.slug,
    title: topic.title,
    description: null,
    lessons: topic.lessons
      .map((slug) => getSampleLessonBySlug(slug))
      .filter((lesson): lesson is PureLesson => Boolean(lesson))
      .map(asListLesson),
  }));
  return [...topics, ...extra];
}
