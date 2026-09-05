import Link from "next/link";

export interface FormulaSitting {
  id: string;
  slug: string;
  title: string;
  formula: string;
}

interface LessonStatus {
  completed: Set<string>;
  started: Set<string>;
}

/** Numbered formula index. Not a map. Not accent cards. */
export function FormulaTrack({
  headingId,
  title,
  legend,
  blurb,
  sittings,
  status,
}: {
  headingId: string;
  title: string;
  legend: string;
  blurb: string;
  sittings: FormulaSitting[];
  status: LessonStatus;
}) {
  const nextSlug = sittings.find((row) => !status.completed.has(row.slug))?.slug;

  return (
    <section aria-labelledby={headingId}>
      <h3 id={headingId} className="text-lg font-semibold tracking-tight text-[var(--ink)]">
        {title}
      </h3>
      <p className="mt-2 font-mono text-[13px] tabular-nums text-[var(--muted)]">{legend}</p>
      <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[var(--muted)]">{blurb}</p>

      <ol className="mt-6 list-none p-0">
        {sittings.map((row, i) => {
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
