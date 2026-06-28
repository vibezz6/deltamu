import { cn } from "@/lib/cn";

interface MobileActionBarProps {
  children: React.ReactNode;
  className?: string;
  sessionActive?: boolean;
  focusMode?: boolean;
}

export function MobileActionBar({
  children,
  className,
  sessionActive,
  focusMode,
}: MobileActionBarProps) {
  return (
    <div
      className={cn(
        "fixed inset-x-0 z-[var(--z-action-bar)] border-t border-[var(--border)] bg-[var(--bg-glass)] px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom,0px))] backdrop-blur-xl sm:hidden",
        sessionActive
          ? "bottom-[calc(env(safe-area-inset-bottom,0px)+var(--sessionbar-height)+1rem)]"
          : focusMode
            ? "bottom-[calc(env(safe-area-inset-bottom,0px)+0.5rem)]"
            : "bottom-[var(--mobile-nav-height)]",
        className,
      )}
    >
      {children}
    </div>
  );
}
