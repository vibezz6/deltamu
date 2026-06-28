import type { ReactNode } from "react";
import { ArrowRight, Brain, Code, FlaskConical } from "lucide-react";
import { cn } from "@/lib/cn";
import { usePreferences, type StemFocus } from "@/stores/preferences";
import { getThread, threadGreeting } from "@/lib/learningThread";
import { getLessonsForFocus } from "@/lib/stemLessons";
import { getActiveStemMistakeCount } from "@/lib/stemMistakes";

type TrackId = NonNullable<StemFocus>;

interface Track {
  id: TrackId;
  name: string;
  /** One quiet line — the channel's character, not a feature list. */
  blurb: string;
  icon: ReactNode;
}

// The 3 tracks as de-boxed "channels". Math keeps "Number sense" first so the
// long-standing e2e selector (/number sense/i) still resolves the Math channel.
const TRACKS: Track[] = [
  {
    id: "math",
    name: "Math",
    blurb: "Number sense, fractions, percents, and algebra — one idea at a time.",
    icon: <Brain size={18} aria-hidden />,
  },
  {
    id: "cs",
    name: "CS",
    blurb: "Bits and binary, encoding, and boolean logic — self-contained blocks.",
    icon: <Code size={18} aria-hidden />,
  },
  {
    id: "science",
    name: "Science",
    blurb: "Density, energy, and forces — real intuition for how things work.",
    icon: <FlaskConical size={18} aria-hidden />,
  },
];

interface Props {
  /** Selecting a track enters the existing commitment flow (set focus + ritual). */
  onStartTrack: (focus: TrackId) => void;
  /** The recessive "sharpen" entry → the existing Sharpen session. */
  onSharpen: () => void;
}

/**
 * SimpleLaunchpad — the instrument "cover". A calm first screen, not a
 * dashboard: a quiet continuity line, a warm serif question, the three tracks
 * as de-boxed channels with honest pre-session progress, and one brass primary
 * CTA on the pre-armed (last-used) track. Lamplight type + the warm desk.
 */
export function SimpleLaunchpad({ onStartTrack, onSharpen }: Props) {
  const stemFocus = usePreferences((s) => s.stemFocus);
  const completedLessonIds = usePreferences((s) => s.completedLessonIds);

  const greeting = threadGreeting(getThread());
  const hasThread = getThread() !== null;
  const weakSpots = getActiveStemMistakeCount();
  // The last-used track is pre-armed; with no history, Math leads.
  const armed: TrackId = stemFocus ?? "math";

  return (
    <div
      className="mx-auto w-full max-w-2xl space-y-10 py-2"
      style={{ animation: "route-fade-in 350ms var(--motion-ease) both" }}
    >
      {/* Continuity band — only when there's a real thread to pick up. */}
      {hasThread ? (
        <p className="text-[12.5px] leading-relaxed text-[var(--text-subtle)]">{greeting}</p>
      ) : null}

      {/* The cover question. */}
      <div className="space-y-2">
        <h1 className="lesson-title-serif text-[clamp(1.75rem,4vw,2.4rem)] font-semibold leading-[1.12] tracking-[-0.01em] text-[var(--text-heading)]">
          What do you want to build today?
        </h1>
        <p className="text-[13.5px] leading-relaxed text-[var(--text-muted)]">
          Pick a track and lock into one focused block.
        </p>
      </div>

      {/* The three tracks as de-boxed channels. */}
      <div className="space-y-1.5">
        {TRACKS.map((track) => {
          const lessons = getLessonsForFocus(track.id);
          const total = lessons.length;
          const done = lessons.filter((l) => completedLessonIds.includes(l.id)).length;
          const isArmed = track.id === armed;
          const cta = done > 0 ? "Continue" : "Start";
          return (
            <button
              key={track.id}
              type="button"
              onClick={() => onStartTrack(track.id)}
              disabled={total === 0}
              className={cn(
                "group flex w-full items-center gap-4 rounded-[var(--radius-md)] px-3.5 py-3.5 text-left transition-colors",
                "disabled:cursor-not-allowed disabled:opacity-50",
                isArmed ? "bg-[var(--accent-bg)]" : "hover:bg-[var(--bg-hover)]",
              )}
            >
              <span
                className={cn(
                  "shrink-0 transition-colors",
                  isArmed
                    ? "text-[var(--accent)]"
                    : "text-[var(--text-subtle)] group-hover:text-[var(--text)]",
                )}
              >
                {track.icon}
              </span>

              <span className="min-w-0 flex-1 space-y-1">
                <span className="flex items-baseline gap-2.5">
                  <span className="text-[16px] font-semibold tracking-tight text-[var(--text-heading)]">
                    {track.name}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-[var(--text-subtle)]">
                    {done} of {total} blocks
                  </span>
                </span>
                <span className="block text-[13px] leading-snug text-[var(--text-muted)]">
                  {track.blurb}
                </span>
              </span>

              <span
                className={cn(
                  "flex shrink-0 items-center gap-1.5 text-[13px] font-medium",
                  isArmed
                    ? "text-[var(--accent)]"
                    : "text-[var(--text-subtle)] opacity-0 transition-opacity group-hover:opacity-100",
                )}
              >
                {isArmed ? cta : null}
                <ArrowRight
                  size={15}
                  className="transition-transform group-hover:translate-x-0.5"
                  aria-hidden
                />
              </span>
            </button>
          );
        })}
      </div>

      {/* Recessive Sharpen line — quiet, not a competing CTA. */}
      {weakSpots > 0 ? (
        <button
          type="button"
          onClick={onSharpen}
          className="inline-flex items-center gap-1.5 font-mono text-[12px] text-[var(--text-subtle)] transition-colors hover:text-[var(--text)]"
        >
          <span>
            {weakSpots} weak spot{weakSpots === 1 ? "" : "s"} · sharpen
          </span>
          <ArrowRight size={13} aria-hidden />
        </button>
      ) : null}
    </div>
  );
}
