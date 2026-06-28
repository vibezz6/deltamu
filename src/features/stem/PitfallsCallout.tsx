import { cn } from "@/lib/cn";

interface Props {
  pitfalls: string[];
  /** Session weak spots collected so far (free-text notes). */
  mistakes: string[];
  /** Dominant mistake type + count, for the pattern line. */
  commonMistakeType: { type: string; count: number };
  simpleMode: boolean;
}

/**
 * PitfallsCallout — the "Common traps" panel shown at the Lock-in stage, plus a
 * summary of the learner's own weak spots this session. Purely presentational;
 * ported from the Vite app (v1.0.0-vite).
 */
export function PitfallsCallout({ pitfalls, mistakes, commonMistakeType, simpleMode }: Props) {
  return (
    <div className={cn("mb-6", simpleMode ? "simple-subcard" : "border-l-[3px] border-l-transparent hover:border-l-[var(--warning-border)] transition-colors")}>
      <div className="section-label mb-2 flex items-center gap-2">
        <span className="text-[var(--warning)]">Common traps</span>
      </div>
      <ul className="text-[13.5px] leading-relaxed space-y-1.5">
        {pitfalls.map((pit, i) => (
          <li key={i} className="flex gap-2">
            <span className="text-[var(--warning)] shrink-0 mt-0.5">⚠</span>
            <span>{pit}</span>
          </li>
        ))}
      </ul>
      {mistakes.length > 0 && (
        <div className="mt-2 pt-2 border-t border-[var(--rule)] text-[12px] text-[var(--warning-fg)] space-y-1">
          <div>Your session weak spots: {mistakes.join(" · ")}</div>
          {commonMistakeType.count > 0 && (
            <div className="text-[11px] text-[var(--text-muted)]">
              Pattern: mostly {commonMistakeType.type} errors ({commonMistakeType.count} total)
            </div>
          )}
        </div>
      )}
    </div>
  );
}
