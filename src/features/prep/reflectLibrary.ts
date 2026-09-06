/**
 * Reflect prompts for Track A sittings 01–10, pulled from the sitting
 * content. The Notebook surfaces this library so vibezz can answer any
 * prompt without opening the desk — never a desk step.
 */
import { PREP_TRACK_A, PREP_SITTINGS } from "@/features/stem/prep";

export interface ReflectPromptEntry {
  n: string;
  slug: string;
  title: string;
  prompt: string;
}

export function reflectLibrary(): ReflectPromptEntry[] {
  return PREP_TRACK_A.flatMap((entry) => {
    const sitting = entry.slug
      ? PREP_SITTINGS.find((lesson) => lesson.slug === entry.slug)
      : null;
    if (!sitting) return [];
    return [
      {
        n: entry.n,
        slug: sitting.slug,
        title: sitting.title,
        prompt: sitting.reflectPrompt,
      },
    ];
  });
}
