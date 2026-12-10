"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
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

export interface ScratchpadCanvasProps {
  paper: ScratchPaper;
  onPaperChange: (paper: ScratchPaper) => void;
  problemKey: string;
}

const ERASER_MASK = "rgba(0, 0, 0, 1)";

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

function toggleClass(pressed: boolean): string {
  return [
    "inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 border px-2.5 font-mono text-[11px] uppercase tracking-[0.06em]",
    "outline-none focus-visible:shadow-[var(--focus-ring)]",
    pressed
      ? "border-[var(--hairline)] bg-[var(--surface)] text-[var(--cyan)]"
      : "border-[var(--hairline)] bg-[var(--sunken)] text-[var(--muted)] hover:border-[var(--ink)] hover:text-[var(--ink)]",
  ].join(" ");
}

function Swatch({ token }: { token: ScratchInk }) {
  const tone =
    token === "accent" ? "bg-[var(--accent)]" : token === "ok" ? "bg-[var(--ok)]" : "bg-[var(--ink)]";
  return <span className={`inline-block h-2 w-2 rounded-full ${tone}`} aria-hidden />;
}

export function ScratchpadCanvas({ paper, onPaperChange, problemKey }: ScratchpadCanvasProps) {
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
    theme.observe(root, { attributes: true, attributeFilter: ["class", "style"] });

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
    <div className="min-w-0 max-w-full space-y-2">
      <div className="flex max-w-full flex-wrap items-center gap-1.5 border border-[var(--hairline)] bg-[var(--surface)] p-1.5">
        <button
          type="button"
          aria-pressed={model.tool === "pen"}
          onClick={() => commit({ type: "tool", tool: "pen" })}
          className={toggleClass(model.tool === "pen")}
        >
          Pen
        </button>
        <button
          type="button"
          aria-pressed={model.tool === "eraser"}
          onClick={() => commit({ type: "tool", tool: "eraser" })}
          className={toggleClass(model.tool === "eraser")}
        >
          Eraser
        </button>
        {(["ink", "accent", "ok"] as const).map((token) => (
          <button
            key={token}
            type="button"
            aria-pressed={model.ink === token}
            onClick={() => commit({ type: "ink", ink: token })}
            className={toggleClass(model.ink === token)}
          >
            <Swatch token={token} />
            {token === "ok" ? "Ok" : token === "accent" ? "Accent" : "Ink"}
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
            className={toggleClass(paper === value)}
          >
            {label}
          </button>
        ))}
        <button type="button" onClick={() => commit({ type: "undo" })} className={toggleClass(false)}>
          Undo
        </button>
        <button type="button" onClick={() => commit({ type: "redo" })} className={toggleClass(false)}>
          Redo
        </button>
        <button type="button" onClick={() => commit({ type: "clear" })} className={toggleClass(false)}>
          Clear
        </button>
      </div>

      <div
        ref={frameRef}
        className="os-workbench-grid relative h-72 w-full max-w-full overflow-hidden border border-[var(--hairline)]"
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
