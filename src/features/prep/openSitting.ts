import { PREP_TRACK_A } from "@/features/stem/prep";

/**
 * Sitting-open model — the /today map -> commitment -> outline -> Idea contract.
 *
 * This is orientation state only: which sitting is targeted, whether the learner
 * is starting cold or resuming, and whether they committed (checked preparation).
 * It never holds desk-step state (Idea/Worked/Try/Check belong to the queue).
 */

export type OpenMode = "cold" | "resume" | "done";

export interface OpenSitting {
  n: string;
  slug: string;
  title: string;
  mode: OpenMode;
  resumeIndex: number | null;
}

export function trackEntry(slug: string): { n: string; title: string } | null {
  const entry = PREP_TRACK_A.find((row) => row.slug === slug);
  return entry ? { n: entry.n, title: entry.title } : null;
}

export function resolveOpenSitting(args: {
  slug: string;
  completed: ReadonlySet<string> | ReadonlyArray<string>;
  cursorIndex: number | null;
}): OpenSitting | null {
  const entry = trackEntry(args.slug);
  if (!entry) return null;
  const completedList = Array.isArray(args.completed)
    ? args.completed
    : [...args.completed];
  const done = completedList.includes(args.slug);
  if (done) return { ...entry, slug: args.slug, mode: "done", resumeIndex: null };
  if (args.cursorIndex !== null && args.cursorIndex > 0) {
    return { ...entry, slug: args.slug, mode: "resume", resumeIndex: args.cursorIndex };
  }
  return { ...entry, slug: args.slug, mode: "cold", resumeIndex: null };
}

export function openActionLabel(open: OpenSitting): string {
  switch (open.mode) {
    case "resume":
      return `Resume Sitting ${open.n}`;
    case "done":
      return `Review Sitting ${open.n}`;
    case "cold":
    default:
      return `Open Sitting ${open.n}`;
  }
}
