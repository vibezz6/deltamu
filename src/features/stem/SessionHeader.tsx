import { Tag } from "@/features/stem/Tag";
import { cn } from "@/lib/cn";

interface SessionHeaderProps {
  focus: string;
  title: string;
  hook: string;
  simpleMode: boolean;
  currentStep: number;
  onPause: () => void;
}

/**
 * SessionHeader — the lesson's top area. Ported from the Vite app (v1.0.0-vite).
 * While working it collapses to a quiet "TRACK · title" breadcrumb + Pause so
 * the active task owns the screen; before the session starts it shows the full
 * title + hook + a meta line.
 */
export function SessionHeader({
  focus,
  title,
  hook,
  simpleMode,
  currentStep,
  onPause,
}: SessionHeaderProps) {
  const working = simpleMode && currentStep > 0;
  return (
    <div className={cn("flex flex-wrap items-start gap-2", working ? "mb-4" : "mb-6")}>
      <div className="flex-1 min-w-0">
        {working ? (
          <div className="lesson-title-serif text-[13px] font-medium tracking-tight text-[var(--text-muted)] truncate">
            <span className="text-[var(--text-subtle)] font-mono text-[10px] uppercase tracking-[0.1em] mr-2">
              {focus.toUpperCase()}
            </span>
            {title}
          </div>
        ) : (
          <>
            <Tag size="sm" tone="mono" className="mb-3 inline-block">
              {focus.toUpperCase()} TRACK
            </Tag>
            <h1 className="lesson-title-serif text-[28px] md:text-[34px] font-semibold tracking-[-0.01em] leading-[1.12] text-[var(--text-heading)]">
              {title}
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-[var(--text-muted)] max-w-[58ch]">
              {hook}
            </p>
          </>
        )}
      </div>

      {simpleMode && (
        <button
          onClick={onPause}
          className="ml-auto self-start text-[10px] px-2 py-0.5 rounded border border-[var(--rule)] text-[var(--text-subtle)] hover:text-[var(--text-muted)] hover:border-[var(--rule-strong)] transition-colors shrink-0"
          title="Esc"
        >
          Pause
        </button>
      )}
    </div>
  );
}
