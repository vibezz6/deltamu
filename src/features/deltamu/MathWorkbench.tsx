"use client";

import type { ReactNode } from "react";
import { ReferencePad } from "./ReferencePad";
import { ScratchpadCanvas } from "./ScratchpadCanvas";
import { StepsPad } from "./StepsPad";
import { ToolsPad } from "./ToolsPad";
import type { ScratchPaper } from "./scratchpad";
import type { GeneratedProblem, KnowledgeNode } from "./types";
import { resolveWorkbenchTab, type WorkbenchTab } from "./workbenchPrefs";

export function ScratchpadToggle({
  pressed,
  onClick,
}: {
  pressed: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={
        pressed
          ? "inline-flex min-h-11 shrink-0 items-center border border-[var(--cyan)] bg-[var(--surface)] px-3 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--cyan)] outline-none focus-visible:shadow-[var(--focus-ring)]"
          : "inline-flex min-h-11 shrink-0 items-center border border-[var(--hairline)] bg-[var(--surface)] px-3 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--muted)] outline-none hover:border-[var(--cyan)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
      }
    >
      Scratchpad
    </button>
  );
}

export function WorkbenchLayout({
  open,
  spacing,
  header,
  children,
  workbench,
  onClose,
}: {
  open: boolean;
  spacing: "space-y-5" | "space-y-6";
  header: ReactNode;
  children: ReactNode;
  workbench: ReactNode;
  onClose?: () => void;
}) {
  return (
    <div className="flex min-h-dvh w-full min-w-0 max-w-full flex-col overflow-x-hidden bg-[var(--bg)]">
      <header className="sticky top-0 z-30 min-h-14 border-b border-[var(--hairline)] bg-[var(--sunken)]/95 backdrop-blur-sm">
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1.5 sm:px-4">
          {header}
        </div>
      </header>
      <div
        className={
          open
            ? "grid min-w-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,58fr)_minmax(18rem,42fr)]"
            : "min-w-0 flex-1"
        }
      >
        <div className={`min-w-0 max-w-full px-3 py-4 sm:px-5 sm:py-5 ${spacing}`}>{children}</div>
        {open ? (
          <aside className="min-w-0 max-w-full border-t border-[var(--hairline)] bg-[var(--surface)] lg:border-l lg:border-t-0">
            {onClose ? (
              <div className="flex items-center justify-between border-b border-[var(--hairline)] px-3 lg:hidden">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--cyan)]">
                  Workbench
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center px-3 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink)]"
                >
                  Close
                </button>
              </div>
            ) : null}
            <div className="min-w-0 max-w-full overflow-x-hidden">{workbench}</div>
          </aside>
        ) : null}
      </div>
    </div>
  );
}

function tabClass(selected: boolean, disabled: boolean): string {
  const base =
    "inline-flex min-h-11 shrink-0 items-center border-b-2 px-1 font-mono text-[11px] uppercase tracking-[0.08em] outline-none focus-visible:shadow-[var(--focus-ring)]";
  if (disabled) {
    return `${base} cursor-not-allowed border-transparent text-[var(--muted)]`;
  }
  if (selected) {
    return `${base} border-[var(--cyan)] text-[var(--ink)]`;
  }
  return `${base} border-transparent text-[var(--muted)] hover:text-[var(--ink)]`;
}

export function MathWorkbench({
  paper,
  onPaperChange,
  problemKey,
  tab,
  onTabChange,
  onUseAnswer,
  reference = null,
  graphPreset,
}: {
  paper: ScratchPaper;
  onPaperChange: (paper: ScratchPaper) => void;
  problemKey: string;
  tab: WorkbenchTab;
  onTabChange: (tab: WorkbenchTab) => void;
  onUseAnswer?: (value: string) => void;
  reference?: KnowledgeNode | null;
  graphPreset?: GeneratedProblem["graphPreset"];
}) {
  const referenceAvailable = Boolean(reference);
  const displayedTab = resolveWorkbenchTab(tab, referenceAvailable);
  const tabs: { id: WorkbenchTab; label: string; name: string; disabled: boolean }[] = [
    { id: "draw", label: "Draw", name: "Draw", disabled: false },
    { id: "tools", label: "Calculator", name: "Tools", disabled: false },
    { id: "reference", label: "Reference", name: "Reference", disabled: !referenceAvailable },
    { id: "steps", label: "Steps", name: "Steps", disabled: false },
  ];

  return (
    <section
      role="region"
      aria-label="Workbench"
      data-workbench="true"
      className="min-w-0 max-w-full bg-[var(--surface)] p-3 sm:p-4"
    >
      <div
        role="tablist"
        aria-label="Workbench sections"
        className="flex max-w-full flex-wrap items-end gap-x-4 gap-y-1 border-b border-[var(--hairline)]"
      >
        {tabs.map((item) => {
          const selected = !item.disabled && item.id === displayedTab;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-label={item.name}
              aria-selected={selected}
              disabled={item.disabled}
              aria-disabled={item.disabled ? "true" : undefined}
              onClick={() => {
                if (item.disabled) return;
                onTabChange(item.id);
              }}
              className={tabClass(selected, item.disabled)}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      <div hidden={displayedTab !== "draw"} className="mt-3 min-w-0 max-w-full">
        <ScratchpadCanvas paper={paper} onPaperChange={onPaperChange} problemKey={problemKey} />
      </div>
      <div hidden={displayedTab !== "steps"} className="mt-3 min-w-0 max-w-full">
        <StepsPad key={problemKey} active={displayedTab === "steps"} onUseAnswer={onUseAnswer} />
      </div>
      <div hidden={displayedTab !== "tools"} className="mt-3 min-w-0 max-w-full overflow-x-hidden">
        <ToolsPad key={problemKey} onUseAnswer={onUseAnswer} graphPreset={graphPreset} />
      </div>
      <div
        hidden={displayedTab !== "reference"}
        className="mt-3 min-w-0 max-w-full overflow-x-hidden"
      >
        {reference ? (
          <div className="max-h-[min(70vh,40rem)] min-w-0 max-w-full overflow-y-auto overflow-x-hidden">
            <ReferencePad node={reference} />
          </div>
        ) : null}
      </div>
    </section>
  );
}
