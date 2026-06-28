import { cn } from "@/lib/cn";
import type { Confidence } from "@/features/stem/calibration";

const OPTIONS: { id: Confidence; label: string }[] = [
  { id: "gut", label: "Just a guess" },
  { id: "think", label: "I think so" },
  { id: "sure", label: "I'm sure" },
];

interface Props {
  value: Confidence | null;
  onPick: (c: Confidence) => void;
}

/** ConfidencePicker — the "how sure are you?" radiogroup. Ported verbatim. */
export function ConfidencePicker({ value, onPick }: Props) {
  const labelId = "confidence-label";
  return (
    <div className="mt-3">
      <div id={labelId} className="text-[11px] text-[var(--text-subtle)] uppercase tracking-[0.08em] mb-1.5">
        How sure are you?
      </div>
      <div role="radiogroup" aria-labelledby={labelId} className="flex gap-2">
        {OPTIONS.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={value === o.id}
            onClick={() => onPick(o.id)}
            className={cn(
              "px-3 py-1.5 rounded-[var(--radius)] text-[12.5px] border transition-all active:scale-[0.97]",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-border)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-panel)]",
              value === o.id
                ? "border-[var(--accent)] bg-[var(--accent-bg)] text-[var(--accent)] font-medium"
                : "border-[var(--rule)] hover:border-[var(--rule-strong)] text-[var(--text-muted)]",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
