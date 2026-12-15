"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { ReferencePad } from "./ReferencePad";
import { StepsPad } from "./StepsPad";
import { ToolsPad } from "./ToolsPad";
import {
  createScratchpadState,
  resolveScratchPalette,
  scratchpadReducer,
  strokesToPaint,
  type ScratchAction,
  type ScratchInk,
  type ScratchpadState,
  type ScratchPalette,
  type ScratchPaper,
  type ScratchPoint,
  type ScratchStroke,
  type ScratchTool,
} from "./scratchpad";
import type { GeneratedProblem, KnowledgeNode } from "./types";
import { resolveWorkbenchTab, type WorkbenchTab } from "./workbenchPrefs";

const ERASER_MASK = "rgba(0, 0, 0, 1)";

const INK_LABELS: Record<ScratchInk, string> = {
  ink: "Black",
  accent: "Rose",
  ok: "Green",
};

function pointerPoints(canvas: HTMLCanvasElement, event: PointerEvent): ScratchPoint[] {
  const rect = canvas.getBoundingClientRect();
  const coalesced = typeof event.getCoalescedEvents === "function" ? event.getCoalescedEvents() : [];
  const samples = coalesced.length > 0 ? coalesced : [event];
  return samples.map((sample) => ({
    x: sample.clientX - rect.left,
    y: sample.clientY - rect.top,
    pressure: typeof sample.pressure === "number" ? sample.pressure : undefined,
  }));
}

function pressureWidth(tool: ScratchTool, pressure: number | undefined): number {
  const base = tool === "eraser" ? 18 : 2.4;
  const amount = pressure == null || pressure <= 0 ? 0.5 : Math.min(pressure, 1);
  return Math.max(1, base * (0.35 + amount * 1.05));
}

function inkColor(ink: ScratchInk, palette: ScratchPalette): string {
  if (ink === "accent") return palette.accent;
  if (ink === "ok") return palette.ok;
  return palette.ink;
}

function drawStroke(ctx: CanvasRenderingContext2D, stroke: ScratchStroke, palette: ScratchPalette) {
  const erasing = stroke.tool === "eraser";
  const color = erasing ? ERASER_MASK : inkColor(stroke.ink, palette);
  if (!color) return;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.globalCompositeOperation = erasing ? "destination-out" : "source-over";
  ctx.strokeStyle = color;
  ctx.fillStyle = color;

  const [first, ...rest] = stroke.points;
  if (!first) {
    ctx.restore();
    return;
  }
  if (rest.length === 0) {
    const radius = Math.max(0.8, pressureWidth(stroke.tool, first.pressure) / 2);
    ctx.beginPath();
    ctx.arc(first.x, first.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  let previous = first;
  for (const point of rest) {
    ctx.beginPath();
    ctx.lineWidth = pressureWidth(stroke.tool, point.pressure ?? previous.pressure);
    ctx.moveTo(previous.x, previous.y);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
    previous = point;
  }
  ctx.restore();
}

function drawPaper(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  paper: ScratchPaper,
  palette: ScratchPalette,
) {
  if (paper === "blank") return;
  if (paper === "dots") {
    const color = palette.muted || palette.hairline;
    if (!color) return;
    ctx.save();
    ctx.fillStyle = color;
    const step = 16;
    for (let y = step; y < height; y += step) {
      for (let x = step; x < width; x += step) {
        ctx.beginPath();
        ctx.arc(x, y, 1.15, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  const color = palette.hairline || palette.ink || palette.muted;
  if (!color) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const midX = width / 2;
  const midY = height / 2;
  ctx.beginPath();
  ctx.moveTo(midX, 10);
  ctx.lineTo(midX, height - 10);
  ctx.moveTo(10, midY);
  ctx.lineTo(width - 10, midY);
  ctx.stroke();
  const tick = 24;
  for (let x = midX + tick; x < width - 12; x += tick) ctx.fillRect(x, midY - 3, 1, 6);
  for (let x = midX - tick; x > 12; x -= tick) ctx.fillRect(x, midY - 3, 1, 6);
  for (let y = midY + tick; y < height - 12; y += tick) ctx.fillRect(midX - 3, y, 6, 1);
  for (let y = midY - tick; y > 12; y -= tick) ctx.fillRect(midX - 3, y, 6, 1);
  ctx.restore();
}

function paintCanvas(
  canvas: HTMLCanvasElement,
  cssWidth: number,
  cssHeight: number,
  state: ScratchpadState,
  paper: ScratchPaper,
  bufferRef: { current: HTMLCanvasElement | null },
) {
  if (cssWidth < 2 || cssHeight < 2) return;
  const raw = window.devicePixelRatio;
  const dpr = Math.min(typeof raw === "number" && raw > 0 ? raw : 1, 2);
  const bufW = Math.max(1, Math.round(cssWidth * dpr));
  const bufH = Math.max(1, Math.round(cssHeight * dpr));
  if (canvas.width !== bufW) canvas.width = bufW;
  if (canvas.height !== bufH) canvas.height = bufH;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const palette = resolveScratchPalette((name) =>
    getComputedStyle(document.documentElement).getPropertyValue(name),
  );

  let buffer = bufferRef.current;
  if (!buffer) {
    buffer = document.createElement("canvas");
    bufferRef.current = buffer;
  }
  if (buffer.width !== bufW) buffer.width = bufW;
  if (buffer.height !== bufH) buffer.height = bufH;
  const off = buffer.getContext("2d");
  if (!off) return;

  off.setTransform(1, 0, 0, 1, 0, 0);
  off.clearRect(0, 0, buffer.width, buffer.height);
  off.setTransform(dpr, 0, 0, dpr, 0, 0);
  for (const stroke of strokesToPaint(state)) drawStroke(off, stroke, palette);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawPaper(ctx, cssWidth, cssHeight, paper, palette);
  ctx.drawImage(buffer, 0, 0, cssWidth, cssHeight);
}

function drawButtonClass(pressed: boolean): string {
  return [
    "inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center gap-1.5 rounded-[var(--radius)] border px-2.5 text-xs font-medium transition-colors",
    "outline-none focus-visible:shadow-[var(--focus-ring)]",
    pressed
      ? "border-[color-mix(in_srgb,var(--accent)_45%,var(--hairline))] bg-[var(--accent-soft)] text-[var(--accent-text)]"
      : "border-[var(--hairline)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]",
  ].join(" ");
}

function PenSwatch({ token }: { token: ScratchInk }) {
  const tone =
    token === "accent" ? "bg-[var(--accent)]" : token === "ok" ? "bg-[var(--ok)]" : "bg-[var(--ink)]";
  return <span className={`inline-block h-2.5 w-2.5 rounded-full ${tone}`} aria-hidden />;
}

function AtelierScratchpadCanvas({
  paper,
  onPaperChange,
  problemKey,
}: {
  paper: ScratchPaper;
  onPaperChange: (paper: ScratchPaper) => void;
  problemKey: string;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bufferRef = useRef<HTMLCanvasElement | null>(null);
  const pointerId = useRef<number | null>(null);
  const paperRef = useRef(paper);
  const problemKeyRef = useRef(problemKey);
  const [model, setModel] = useState(() => createScratchpadState({ paper }));
  const modelRef = useRef(model);
  paperRef.current = paper;

  const drawRef = useRef(() => {});
  drawRef.current = () => {
    const frame = frameRef.current;
    const canvas = canvasRef.current;
    if (!frame || !canvas) return;
    paintCanvas(canvas, frame.clientWidth, frame.clientHeight, modelRef.current, paperRef.current, bufferRef);
  };

  const commit = useCallback((action: ScratchAction) => {
    const next = scratchpadReducer(modelRef.current, action);
    if (next === modelRef.current) return;
    modelRef.current = next;
    setModel(next);
    drawRef.current();
  }, []);

  useEffect(() => {
    commit({ type: "paper", paper });
  }, [commit, paper]);

  useEffect(() => {
    if (problemKeyRef.current === problemKey) return;
    problemKeyRef.current = problemKey;
    commit({ type: "resetForProblem" });
  }, [commit, problemKey]);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const redraw = () => drawRef.current();
    const observer = new ResizeObserver(redraw);
    observer.observe(frame);
    window.addEventListener("resize", redraw);

    const root = document.documentElement;
    const theme = new MutationObserver(redraw);
    theme.observe(root, { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-palette"] });

    let media: MediaQueryList | null = null;
    try {
      media = window.matchMedia("(prefers-color-scheme: dark)");
      media.addEventListener("change", redraw);
    } catch {
      media = null;
    }

    redraw();
    return () => {
      observer.disconnect();
      theme.disconnect();
      window.removeEventListener("resize", redraw);
      media?.removeEventListener("change", redraw);
    };
  }, []);

  const endPointer = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (pointerId.current !== event.pointerId) return;
    pointerId.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    commit({ type: "end" });
  };

  return (
    <div className="min-w-0 max-w-full space-y-2.5">
      <div className="flex max-w-full flex-wrap items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-1.5">
        <button
          type="button"
          aria-pressed={model.tool === "pen"}
          onClick={() => commit({ type: "tool", tool: "pen" })}
          className={drawButtonClass(model.tool === "pen")}
        >
          Pen
        </button>
        <button
          type="button"
          aria-pressed={model.tool === "eraser"}
          onClick={() => commit({ type: "tool", tool: "eraser" })}
          className={drawButtonClass(model.tool === "eraser")}
        >
          Eraser
        </button>
        {(["ink", "accent", "ok"] as const).map((token) => (
          <button
            key={token}
            type="button"
            aria-pressed={model.ink === token}
            onClick={() => commit({ type: "ink", ink: token })}
            className={drawButtonClass(model.ink === token)}
          >
            <PenSwatch token={token} />
            <span>{INK_LABELS[token]}</span>
          </button>
        ))}
        {(
          [
            ["blank", "Blank"],
            ["dots", "Dot grid"],
            ["axes", "XY axes"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={paper === value}
            onClick={() => onPaperChange(value)}
            className={drawButtonClass(paper === value)}
          >
            {label}
          </button>
        ))}
        <button type="button" onClick={() => commit({ type: "undo" })} className={drawButtonClass(false)}>
          Undo
        </button>
        <button type="button" onClick={() => commit({ type: "redo" })} className={drawButtonClass(false)}>
          Redo
        </button>
        <button type="button" onClick={() => commit({ type: "clear" })} className={drawButtonClass(false)}>
          Clear
        </button>
      </div>

      <div
        ref={frameRef}
        className="os-workbench-grid relative h-72 w-full max-w-full overflow-hidden rounded-[var(--radius-lg)] border border-[var(--hairline)]"
      >
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M50 6 V94 M6 50 H94"
            fill="none"
            stroke="var(--hairline)"
            strokeWidth="0.35"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <canvas
          ref={canvasRef}
          aria-label="Scratchpad drawing canvas"
          tabIndex={-1}
          className="absolute inset-0 h-full w-full max-w-full touch-none outline-none"
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            const canvas = event.currentTarget;
            pointerId.current = event.pointerId;
            canvas.setPointerCapture(event.pointerId);
            canvas.focus({ preventScroll: true });
            event.preventDefault();
            const [first, ...rest] = pointerPoints(canvas, event.nativeEvent);
            if (!first) return;
            commit({ type: "begin", point: first });
            for (const point of rest) commit({ type: "extend", point });
          }}
          onPointerMove={(event) => {
            if (pointerId.current !== event.pointerId) return;
            for (const point of pointerPoints(event.currentTarget, event.nativeEvent)) {
              commit({ type: "extend", point });
            }
          }}
          onPointerUp={endPointer}
          onPointerCancel={endPointer}
        />
      </div>
    </div>
  );
}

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
          ? "inline-flex min-h-9 shrink-0 items-center rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_40%,var(--hairline))] bg-[var(--accent-soft)] px-3 text-xs font-medium text-[var(--accent-text)] outline-none transition-colors focus-visible:shadow-[var(--focus-ring)]"
          : "inline-flex min-h-9 shrink-0 items-center rounded-[var(--radius)] border border-transparent bg-transparent px-3 text-xs font-medium text-[var(--muted)] outline-none transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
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
      <header className="sticky top-0 z-30 border-b border-[var(--hairline)] bg-[var(--surface)]/95 backdrop-blur-sm">
        <div className="flex min-h-12 min-w-0 max-w-full items-center gap-2 px-3 sm:px-5">
          {header}
        </div>
      </header>
      <div
        className={
          open
            ? "grid min-w-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,56fr)_minmax(20rem,44fr)]"
            : "min-w-0 flex-1"
        }
      >
        <div className={`min-w-0 max-w-full px-4 py-6 sm:px-6 sm:py-8 ${spacing}`}>{children}</div>
        {open ? (
          <aside className="min-w-0 max-w-full border-t border-[var(--hairline)] bg-[var(--surface-2)]/60 p-3 sm:p-4 lg:border-l lg:border-t-0">
            {onClose ? (
              <div className="mb-2 flex items-center justify-between px-1 lg:hidden">
                <p className="text-xs font-medium text-[var(--muted)]">Scratchpad</p>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-10 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)]"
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
    "inline-flex min-h-10 shrink-0 items-center rounded-[calc(var(--radius)-2px)] px-3 text-xs font-medium outline-none transition-colors focus-visible:shadow-[var(--focus-ring)]";
  if (disabled) {
    return `${base} cursor-not-allowed text-[var(--muted)]/50`;
  }
  if (selected) {
    return `${base} border border-[color-mix(in_srgb,var(--accent)_30%,var(--hairline))] bg-[var(--accent-soft)] text-[var(--accent-text)]`;
  }
  return `${base} border border-transparent text-[var(--muted)] hover:text-[var(--ink)]`;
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
  examMode = false,
}: {
  paper: ScratchPaper;
  onPaperChange: (paper: ScratchPaper) => void;
  problemKey: string;
  tab: WorkbenchTab;
  onTabChange: (tab: WorkbenchTab) => void;
  onUseAnswer?: (value: string) => void;
  reference?: KnowledgeNode | null;
  graphPreset?: GeneratedProblem["graphPreset"];
  /** When true (timed quizzes / diagnostic), keep blank scratch paper open and lock solver/reference tabs. */
  examMode?: boolean;
}) {
  const referenceAvailable = Boolean(reference) && !examMode;
  const displayedTab = examMode ? "draw" : resolveWorkbenchTab(tab, referenceAvailable);
  const tabs: { id: WorkbenchTab; label: string; name: string; disabled: boolean }[] = [
    { id: "draw", label: "Draw", name: "Draw", disabled: false },
    { id: "tools", label: "Calculator", name: "Tools", disabled: examMode },
    { id: "reference", label: "Reference", name: "Reference", disabled: !referenceAvailable },
    { id: "steps", label: "Steps", name: "Steps", disabled: examMode },
  ];

  return (
    <section
      role="region"
      aria-label="Workbench"
      data-workbench="true"
      className="min-w-0 max-w-full rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-3.5 shadow-[var(--sheet-shadow)] sm:p-4"
    >
      <div
        role="tablist"
        aria-label="Workbench sections"
        className="flex max-w-full flex-wrap items-center gap-1 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-1"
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
      <div hidden={displayedTab !== "draw"} className="mt-3.5 min-w-0 max-w-full">
        <AtelierScratchpadCanvas paper={paper} onPaperChange={onPaperChange} problemKey={problemKey} />
      </div>
      <div hidden={displayedTab !== "steps"} className="mt-3.5 min-w-0 max-w-full">
        <StepsPad key={problemKey} active={displayedTab === "steps"} onUseAnswer={onUseAnswer} />
      </div>
      <div hidden={displayedTab !== "tools"} className="mt-3.5 min-w-0 max-w-full overflow-x-hidden">
        <ToolsPad key={problemKey} onUseAnswer={onUseAnswer} graphPreset={graphPreset} />
      </div>
      <div
        hidden={displayedTab !== "reference"}
        className="mt-3.5 min-w-0 max-w-full overflow-x-hidden"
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
