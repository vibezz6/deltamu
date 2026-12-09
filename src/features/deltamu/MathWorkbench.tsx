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
          ? "inline-flex min-h-10 shrink-0 items-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] outline-none focus-visible:shadow-[var(--focus-ring)]"
          : "inline-flex min-h-10 shrink-0 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-3 text-xs font-medium text-[var(--muted)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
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
}: {
  open: boolean;
  spacing: "space-y-5" | "space-y-6";
  header: ReactNode;
  children: ReactNode;
  workbench: ReactNode;
}) {
  const shell = open
    ? spacing === "space-y-6"
      ? "mx-auto w-full min-w-0 max-w-2xl space-y-6 lg:max-w-5xl"
      : "mx-auto w-full min-w-0 max-w-2xl space-y-5 lg:max-w-5xl"
    : spacing === "space-y-6"
      ? "mx-auto w-full min-w-0 max-w-2xl space-y-6"
      : "mx-auto w-full min-w-0 max-w-2xl space-y-5";

  return (
    <div className={shell}>
      {header}
      {open ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-start">
          <div className="min-w-0">{children}</div>
          <div className="min-w-0">{workbench}</div>
        </div>
      ) : (
        children
      )}
    </div>
  );
}

function tabClass(selected: boolean, disabled: boolean): string {
  if (disabled) {
    return "inline-flex min-h-10 shrink-0 cursor-not-allowed items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-3 text-xs font-medium text-[var(--muted)]";
  }
  if (selected) {
    return "inline-flex min-h-10 shrink-0 items-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--bg)] px-3 text-xs font-medium text-[var(--ink)] outline-none focus-visible:shadow-[var(--focus-ring)]";
  }
  return "inline-flex min-h-10 shrink-0 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-3 text-xs font-medium text-[var(--muted)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]";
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
  const tabs: { id: WorkbenchTab; label: string; disabled: boolean }[] = [
    { id: "draw", label: "Draw", disabled: false },
    { id: "steps", label: "Steps", disabled: false },
    { id: "tools", label: "Tools", disabled: false },
    { id: "reference", label: "Reference", disabled: !referenceAvailable },
  ];

  return (
    <section
      role="region"
      aria-label="Workbench"
      data-workbench="true"
      className="min-w-0 max-w-full rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-3 sm:p-4"
    >
      <div role="tablist" aria-label="Workbench sections" className="flex max-w-full flex-wrap gap-1.5">
        {tabs.map((item) => {
          const selected = !item.disabled && item.id === displayedTab;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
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
