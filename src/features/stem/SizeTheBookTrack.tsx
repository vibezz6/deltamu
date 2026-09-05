import Link from "next/link";
import { SIZE_THE_BOOK_LESSONS } from "@/features/stem/sizeTheBook";
import { SIZE_THE_BOOK_SLUGS } from "@/lib/plan/topics";

interface TrackLesson {
  id: string;
  slug: string;
  title: string;
}

interface LessonStatus {
  completed: Set<string>;
  started: Set<string>;
}

/**
 * Size the book — a paper index: number, title, formula.
 * Not a map, not accent cards, not the 42-lesson dump.
 */
export function SizeTheBookTrack({
  lessons,
  status,
}: {
  lessons: TrackLesson[];
  status: LessonStatus;
}) {
  const bySlug = new Map(lessons.map((lesson) => [lesson.slug, lesson]));
  const ordered = SIZE_THE_BOOK_SLUGS.map((slug) => {
    const row = bySlug.get(slug);
    const authored = SIZE_THE_BOOK_LESSONS.find((lesson) => lesson.slug === slug);
    if (!row && !authored) return null;
    return {
      id: row?.id ?? authored!.id,
      slug,
      title: row?.title ?? authored!.title,
      formula: authored?.teach?.[0]?.takeaway ?? "",
    };
  }).filter((row): row is NonNullable<typeof row> => Boolean(row));

  const nextSlug = ordered.find((row) => !status.completed.has(row.slug))?.slug;

  return (
    <section aria-labelledby="size-the-book-heading">
      <h3
        id="size-the-book-heading"
        className="text-lg font-semibold tracking-tight text-[var(--ink)]"
      >
        Size the book
      </h3>
      <p className="mt-2 font-mono text-[13px] tabular-nums text-[var(--muted)]">
        ~$4k · $30 risk · 2R · 2–4 nanos · 0.50 tick
      </p>
      <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[var(--muted)]">
        Math that sizes a trade. One sitting. Paper. Copy the line, then do it
        on a nano.
      </p>

      <ol className="mt-6 list-none p-0">
        {ordered.map((row, i) => {
          const done = status.completed.has(row.slug);
          const next = row.slug === nextSlug;
          return (
            <li key={row.id}>
              <Link
                href={`/learn/${row.slug}`}
                className="flex items-baseline gap-4 border-t border-[var(--hairline)] py-3.5 outline-none last:border-b focus-visible:shadow-[var(--focus-ring)]"
              >
                <span
                  className={
                    next
                      ? "w-6 shrink-0 font-mono text-[13px] tabular-nums text-[var(--ink)]"
                      : "w-6 shrink-0 font-mono text-[13px] tabular-nums text-[var(--muted)]"
                  }
                  aria-hidden
                >
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className={
                      next
                        ? "text-[15px] font-medium text-[var(--ink)]"
                        : "text-[15px] font-medium text-[var(--muted)]"
                    }
                  >
                    {row.title}
                  </p>
                  {row.formula ? (
                    <p
                      className={
                        next
                          ? "mt-1 font-mono text-[13px] leading-snug text-[var(--ink)]"
                          : "mt-1 font-mono text-[13px] leading-snug text-[var(--muted)]"
                      }
                    >
                      {row.formula}
                    </p>
                  ) : null}
                </div>
                {done ? (
                  <span className="shrink-0 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
                    Done
                  </span>
                ) : next ? (
                  <span className="shrink-0 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--accent)]">
                    Next
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
