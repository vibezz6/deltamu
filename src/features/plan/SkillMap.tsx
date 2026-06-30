import Link from "next/link";
import { Lock } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";
import type { PlanItemState } from "@/lib/supabase/types";

/**
 * SkillMap — a calm vertical path through the math topics.
 *
 * A quiet subway-ish line: each topic is a node on a single descending track,
 * joined by hairline connectors. Every node carries a topic title, a lesson
 * count, and a single state chip (available / in progress / done / locked /
 * skipped). The suggested starting line and any open topics wear the indigo
 * accent; locked topics recede to muted ink.
 *
 * There is deliberately NO gamification here — no points, streaks, XP, badges,
 * or progress bars. Locked nodes are never a dead end: each offers a gentle
 * "Jump ahead" affordance that reveals an encouraging note and a way to start
 * anyway, framed as a choice rather than a penalty.
 *
 * Presentational and server-renderable on purpose (the skip-ahead uses a native
 * <details> disclosure, no client JS), so the whole path renders end-to-end —
 * and is screenshot-able — even with no Supabase project connected.
 */

export interface SkillMapNode {
  topicSlug: string;
  title: string;
  state: PlanItemState;
  /** Number of lessons in the topic — shown as a quiet count, never a score. */
  lessonCount: number;
  /** Lessons completed in this topic, when known — for a quiet "N of M done". */
  completedCount?: number;
  /** Deep link to the topic's next (or first) lesson, e.g. `/learn/<slug>`. */
  href: string;
}

/** The gentle, never-punitive note revealed under a locked node's skip-ahead. */
export const SKIP_AHEAD_NOTE =
  "You can start here — you may want to brush up on the earlier topics first.";

const STATE_LABEL: Record<PlanItemState, string> = {
  locked: "Locked",
  available: "Available",
  in_progress: "In progress",
  done: "Done",
  skipped: "Skipped",
};

/** States that read as "open" — emphasized with the accent and linkable. */
function isOpen(state: PlanItemState): boolean {
  return state === "available" || state === "in_progress" || state === "done";
}

export function SkillMap({ nodes }: { nodes: SkillMapNode[] }) {
  if (nodes.length === 0) return null;

  // The suggested starting line is the deepest still-available topic — the
  // furthest on-ramp the learner is ready for. Emphasized as "Start here".
  const recommendedSlug = [...nodes]
    .reverse()
    .find((node) => node.state === "available")?.topicSlug;

  return (
    <ol className="mt-8">
      {nodes.map((node, index) => (
        <SkillNode
          key={node.topicSlug}
          node={node}
          recommended={node.topicSlug === recommendedSlug}
          isLast={index === nodes.length - 1}
        />
      ))}
    </ol>
  );
}

function SkillNode({
  node,
  recommended,
  isLast,
}: {
  node: SkillMapNode;
  recommended: boolean;
  isLast: boolean;
}) {
  const open = isOpen(node.state);
  const locked = node.state === "locked";
  const label =
    recommended && node.state === "available" ? "Start here" : STATE_LABEL[node.state];

  return (
    <li className="flex gap-4">
      {/* Rail: a node marker and the hairline connector down to the next node. */}
      <div className="flex flex-col items-center" aria-hidden>
        <span
          className={cn(
            "mt-2 h-3 w-3 shrink-0 rounded-full border",
            recommended
              ? "border-[var(--accent)] bg-[var(--accent)]"
              : open
                ? "border-[var(--accent)] bg-[var(--surface)]"
                : "border-[var(--hairline)] bg-[var(--surface)]",
          )}
        />
        {!isLast ? <span className="my-1 w-px flex-1 bg-[var(--hairline)]" /> : null}
      </div>

      {/* Content: linkable when open, a gentle skip-ahead when locked. */}
      <div className={cn("min-w-0 flex-1", isLast ? "pb-0" : "pb-6")}>
        {locked ? (
          <LockedNode node={node} label={label} />
        ) : (
          <Link
            href={node.href}
            className="block rounded-[var(--radius-lg)] outline-none focus-visible:shadow-[var(--focus-ring)]"
          >
            <NodeCard node={node} label={label} recommended={recommended} interactive />
          </Link>
        )}
      </div>
    </li>
  );
}

function NodeCard({
  node,
  label,
  recommended,
  interactive,
}: {
  node: SkillMapNode;
  label: string;
  recommended: boolean;
  interactive?: boolean;
}) {
  return (
    <Card
      variant={recommended ? "accent" : "default"}
      density="compact"
      interactive={interactive}
      className="flex items-baseline justify-between gap-4"
    >
      <div className="min-w-0">
        <p className="truncate text-[15px] font-medium text-[var(--ink)]">{node.title}</p>
        <LessonCount count={node.lessonCount} done={node.completedCount} />
      </div>
      <StateChip label={label} tone="accent" />
    </Card>
  );
}

function LockedNode({ node, label }: { node: SkillMapNode; label: string }) {
  return (
    <Card variant="quiet" density="compact" className="space-y-3">
      <div className="flex items-baseline justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate text-[15px] font-medium text-[var(--muted)]">
            {node.title}
          </p>
          <LessonCount count={node.lessonCount} done={node.completedCount} />
        </div>
        <StateChip
          label={label}
          tone="muted"
          icon={<Lock className="h-3 w-3" aria-hidden />}
        />
      </div>

      {/* Gentle skip-ahead: a native disclosure — no JS, renders offline. */}
      <details className="group">
        <summary className="inline-flex w-fit cursor-pointer list-none items-center rounded-[var(--radius)] text-[13px] text-[var(--muted)] underline-offset-4 outline-none hover:text-[var(--ink)] hover:underline focus-visible:shadow-[var(--focus-ring)] [&::-webkit-details-marker]:hidden">
          Jump ahead
        </summary>
        <div className="mt-3 border-l-2 border-[var(--hairline)] pl-4">
          <p className="text-sm leading-relaxed text-[var(--ink)]">{SKIP_AHEAD_NOTE}</p>
          <Link
            href={node.href}
            className="mt-2 inline-flex items-center rounded-[var(--radius)] text-sm font-medium text-[var(--accent)] underline-offset-4 outline-none hover:underline focus-visible:shadow-[var(--focus-ring)]"
          >
            Start {node.title} anyway
          </Link>
        </div>
      </details>
    </Card>
  );
}

function LessonCount({ count, done }: { count: number; done?: number }) {
  const text =
    done != null && done > 0
      ? `${done} of ${count} done`
      : `${count} ${count === 1 ? "lesson" : "lessons"}`;
  return (
    <p className="tabular mt-1 font-mono text-[11px] uppercase tracking-wide text-[var(--muted)]">
      {text}
    </p>
  );
}

function StateChip({
  label,
  tone,
  icon,
}: {
  label: string;
  tone: "accent" | "muted";
  icon?: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em]",
        tone === "accent"
          ? "border-[var(--accent)] text-[var(--accent)]"
          : "border-[var(--hairline)] text-[var(--muted)]",
      )}
    >
      {icon}
      {label}
    </span>
  );
}
