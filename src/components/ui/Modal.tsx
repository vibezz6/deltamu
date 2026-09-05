"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  /** id of the element labelling the dialog (for aria-labelledby). */
  labelledBy?: string;
  ariaLabel?: string;
  /** Click on the backdrop closes the dialog (default true). */
  closeOnBackdrop?: boolean;
  panelClassName?: string;
}

/**
 * Accessible modal shell: backdrop + role="dialog"/aria-modal, Escape-to-close,
 * focus moved to the panel on open and restored to the trigger on close.
 * Self-contained (no external hooks) so it can stand alone in the new foundation.
 */
export function Modal({
  open,
  onClose,
  children,
  labelledBy,
  ariaLabel,
  closeOnBackdrop = true,
  panelClassName,
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    restoreRef.current = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      restoreRef.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      onClick={
        closeOnBackdrop
          ? (e) => {
              if (e.target === e.currentTarget) onClose();
            }
          : undefined
      }
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-label={ariaLabel}
        tabIndex={-1}
        className={cn(
          "w-full max-w-md rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6 text-[var(--ink)] outline-none",
          panelClassName,
        )}
      >
        {children}
      </div>
    </div>
  );
}
