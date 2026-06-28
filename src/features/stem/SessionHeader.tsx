import { Button, Tag } from "@/components/ui";
import { cn } from "@/lib/cn";

interface SessionHeaderProps {
  focus: string;
  title: string;
  hook: string;
  simpleMode: boolean;
  sessionStarted: boolean;
  currentStep: number;
  /** Counts shown in the start-screen meta line. */
  repCount: number;
  proveItCount: number;
  estMinutes: number;
  onPause: () => void;
  onBegin: () => void;
}

/**
 * SessionHeader (a.k.a. SessionTopBar) — the lesson's top area. While working in
 * simple mode it collapses to a quiet "TRACK · title" breadcrumb + Pause so the
 * active task owns the screen; before the session starts it shows the full
 * title + hook (and, in focus mode, the Start button) + a meta line. Extracted
 * from PureSTEMLesson (Phase 2); behavior-identical.
 */
export function SessionHeader({
  focus,
  title,
  hook,
  simpleMode,
  sessionStarted,
  currentStep,
  repCount,
  proveItCount,
  estMinutes,
  onPause,
  onBegin,
}: SessionHeaderProps) {
  const working = simpleMode && sessionStarted && currentStep > 0;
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

      {simpleMode && sessionStarted && (
        <button
          onClick={onPause}
          className="ml-auto self-start text-[10px] px-2 py-0.5 rounded border border-[var(--rule)] text-[var(--text-subtle)] hover:text-[var(--text-muted)] hover:border-[var(--rule-strong)] transition-colors shrink-0"
          title="Esc"
        >
          Pause
        </button>
      )}

      {!sessionStarted ? (
        <div className="mt-6">
          {!simpleMode && (
            <Button
              size="lg"
              variant="primary"
              className="w-full py-3 text-[15px] font-medium"
              onClick={onBegin}
              data-step-action
            >
              Start session →
            </Button>
          )}
          <p className={cn("text-[12px] text-[var(--text-subtle)]", simpleMode ? "mt-3" : "mt-2 text-center")}>
            {repCount} reps · {proveItCount} Prove It questions · ~{estMinutes} min
          </p>
        </div>
      ) : null}
    </div>
  );
}
