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
  return dbLessonToPureLesson(asDbLesson(row));
}

function buildPlayableLessons(): PureLesson[] {
  const out: PureLesson[] = [];
  for (const row of GENERATED_LESSONS) {
    const sample = getSampleLessonBySlug(row.slug);
    if (sample) {
      out.push(sample);
      continue;
    }
    const pure = dbLessonToPureLesson(asDbLesson(row));
    if (pure) out.push(pure);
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
      topics: GENERATED_TOPICS.filter((topic) => topic.subject_id === subject.id).map((topic) => ({
        id: topic.id,
        slug: topic.slug,
        title: topic.title,
        description: topic.description,
        lessons: byTopic.get(topic.id) ?? [],
      })),
    })),
  };
}
