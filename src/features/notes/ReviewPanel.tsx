import Link from "next/link";
import { BookOpen, Clock, History, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/Card";
import type { ReviewSnapshot } from "@/features/notes/queries";

interface ReviewPanelProps {
  snapshot: ReviewSnapshot;
  /**
   * Suppress the "due for a second look" section and its CTA. On /review the
   * active drill above already handles due items, so the panel shows only recent
   * notes + recent slips. Defaults to true for any other surface.
   */
  showDue?: boolean;
}

/**
 * ReviewPanel — a calm, encouraging look at "what you've been working on":
 * recent notes, due spaced-repetition items, and recent mistakes. It resurfaces
 * and gently invites a revisit; it is never a quiz and never scolds. Each
 * section simply hides when there's nothing to show.
 *
 * Server component — it only renders the snapshot the query layer resolved
 * (owner-only when live; the bundled demo snapshot otherwise).
 */
export function ReviewPanel({ snapshot, showDue = true }: ReviewPanelProps) {
  const { recentNotes, dueReviews, recentMistakes } = snapshot;
  const showDueSection = showDue && dueReviews.length > 0;
  const hasAnything =
    recentNotes.length > 0 || showDueSection || recentMistakes.length > 0;

  return (
    <Card variant="quiet" density="roomy" className="space-y-6">
      <div className="space-y-1">
        <p className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
          <Sparkles className="h-3.5 w-3.5" aria-hidden /> Review
        </p>
        <h2 className="text-lg font-semibold tracking-tight text-[var(--ink)]">
          What you&apos;ve been working on
        </h2>
        <p className="text-sm leading-relaxed text-[var(--muted)]">
          A gentle place to land — recent notes and the slips worth noticing. No
          pressure, just a nudge.
        </p>
      </div>

      {!hasAnything ? (
        <p className="text-sm leading-relaxed text-[var(--muted)]">
          Nothing to resurface yet. As you write notes and work through lessons,
          this fills in quietly.
        </p>
      ) : (
        <div className="space-y-6">
          {recentNotes.length > 0 ? (
            <ReviewSection
              icon={<BookOpen className="h-3.5 w-3.5" aria-hidden />}
              title="Recent notes"
            >
              <ul className="space-y-1.5">
                {recentNotes.map((note) => (
                  <li key={note.id}>
                    <Link
                      href={`/notes/${note.id}`}
                      className="text-[15px] text-[var(--ink)] underline-offset-4 transition-colors hover:text-[var(--accent)] hover:underline"
                    >
                      {note.title?.trim() || "Untitled note"}
                    </Link>
                  </li>
                ))}
              </ul>
            </ReviewSection>
          ) : null}

          {showDueSection ? (
            <ReviewSection
              icon={<Clock className="h-3.5 w-3.5" aria-hidden />}
              title={`Due for a second look · ${dueReviews.length}`}
            >
              <ul className="space-y-1.5">
                {dueReviews.map((item, i) => (
                  <li key={`${item.label}-${i}`} className="text-[15px] text-[var(--ink)]">
                    {item.label}
                  </li>
                ))}
              </ul>
              <Link
                href="/review"
                className="mt-2 inline-block text-[13px] text-[var(--accent)] underline-offset-4 hover:underline"
              >
                Start review →
              </Link>
            </ReviewSection>
          ) : null}

          {recentMistakes.length > 0 ? (
            <ReviewSection
              icon={<History className="h-3.5 w-3.5" aria-hidden />}
              title="Recent slips"
            >
              <ul className="space-y-1.5">
                {recentMistakes.map((m, i) => (
                  <li
                    key={`${m.label}-${i}`}
                    className="flex items-baseline justify-between gap-3 text-[15px] text-[var(--ink)]"
                  >
                    <span className="min-w-0 truncate">{m.label}</span>
                    {m.mistakeType ? (
                      <span className="shrink-0 font-mono text-[11px] uppercase tracking-wide text-[var(--muted)]">
                        {m.mistakeType}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </ReviewSection>
          ) : null}
        </div>
      )}

      {!snapshot.configured ? (
        <p className="border-t border-[var(--hairline)] pt-4 text-[13px] leading-relaxed text-[var(--muted)]">
          This is a preview built from the sample note. Connect a Supabase
          project and sign in to resurface your real notes, reviews, and
          mistakes.
        </p>
      ) : null}
    </Card>
  );
}

function ReviewSection({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h3 className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wide text-[var(--muted)]">
        {icon} {title}
      </h3>
      <div className="mt-2">{children}</div>
    </div>
  );
}
