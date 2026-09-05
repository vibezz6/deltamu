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
  kicker,
}: {
  headingId: string;
  title: string;
  legend: string;
  blurb: string;
  sittings: FormulaSitting[];
  status: LessonStatus;
  kicker?: string;
}) {
  const nextSlug = sittings.find((row) => !status.completed.has(row.slug))?.slug;
  const doneCount = sittings.filter((row) => status.completed.has(row.slug)).length;

  return (
    <section aria-labelledby={headingId}>
      {kicker ? (
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
          {kicker}
        </p>
      ) : null}
      <h3 id={headingId} className="mt-2 text-xl font-semibold tracking-tight text-[var(--ink)]">
        {title}
      </h3>
      <p className="mt-1 font-mono text-[12px] tabular-nums text-[var(--muted)]">
        {doneCount}/{sittings.length} done · {legend}
      </p>
      <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-[var(--muted)]">{blurb}</p>

      <details open className="group mt-6">
        <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded text-sm text-[var(--muted)] outline-none transition-colors hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] [&::-webkit-details-marker]:hidden">
          <span aria-hidden className="font-mono text-[12px] group-open:hidden">+</span>
          <span aria-hidden className="font-mono text-[12px] hidden group-open:inline">−</span>
          {sittings.length} {sittings.length === 1 ? "sitting" : "sittings"}
        </summary>
        <ol className="list-none p-0">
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
      </details>
    </section>
  );
}
