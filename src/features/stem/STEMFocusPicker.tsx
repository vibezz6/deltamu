import { Card } from "@/components/ui";
import { cn } from "@/lib/cn";
import { usePreferences, type StemFocus } from "@/stores/preferences";
import { Brain, Code, FlaskConical } from "lucide-react";

interface Props {
  compact?: boolean;
  onSelect?: (focus: NonNullable<StemFocus>) => void;
}

export function STEMFocusPicker({ compact = false, onSelect }: Props) {
  const stemFocus = usePreferences((s) => s.stemFocus);
  const setStemFocus = usePreferences((s) => s.setStemFocus);

  const options: { id: StemFocus; label: string; desc: string; icon: React.ReactNode }[] = [
    {
      id: "math",
      label: "Math",
      desc: "Number sense → fractions → percents → algebra. Paper-first, one idea at a time.",
      icon: <Brain size={18} />,
    },
    {
      id: "cs",
      label: "CS",
      desc: "Bits & binary → encoding → boolean logic. Self-contained, built for focused sessions.",
      icon: <Code size={18} />,
    },
    {
      id: "science",
      label: "Science",
      desc: "How things work — density, energy, forces. Build real intuition for the physical world.",
      icon: <FlaskConical size={18} />,
    },
  ];

  return (
    <Card 
      variant="default" 
      density={compact ? "compact" : "roomy"} 
      className="space-y-4 border-[var(--rule-strong)]"
    >
      <div className="flex items-center justify-between">
        <div className="text-base font-semibold tracking-tight text-[var(--text-heading)]">
          {stemFocus ? "Your track" : "What are you building today?"}
        </div>
        {stemFocus && (
        <span className="text-xs px-1.5 py-0.5 rounded bg-[var(--accent-bg)] text-[var(--accent)] font-mono tracking-widest">
          {stemFocus.toUpperCase()}
        </span>
        )}
      </div>
      
      <div className="text-[13px] leading-relaxed text-[var(--text-muted)] max-w-prose">
        {stemFocus
          ? "You're locked into a track. Every block is self-contained — learn the idea, prove it, practice it, move on."
          : "Pick a track to lock into. Everything stays offline and paper-first — built for real focus sessions."}
      </div>

      <div className="grid gap-3 sm:grid-cols-3" style={{ animation: 'stagger-in 350ms var(--motion-ease) both' }}>
        {options.map((opt) => {
          const isActive = stemFocus === opt.id;
          return (
            <button
              key={opt.id!}
              onClick={() => {
                setStemFocus(opt.id);
                if (opt.id && onSelect) onSelect(opt.id);
              }}
              className={cn(
                "group text-left rounded-[var(--radius-md)] border p-4 transition-all",
                "flex flex-col gap-2",
                isActive 
                  ? "border-[var(--accent)] bg-[var(--bg-panel)] shadow-sm" 
                  : "border-[var(--rule)] bg-[var(--bg-panel)] hover:border-[var(--accent-border)] hover:shadow-sm active:scale-[0.985]"
              )}
            >
              <div className="flex items-center gap-3">
                <div className={cn(
                  "p-1.5 rounded-md transition-colors",
                  isActive ? "bg-[var(--accent)] text-[var(--accent-fg)]" : "bg-[var(--bg-sunken)] text-[var(--text)] group-hover:text-[var(--accent)]"
                )}>
                  {opt.icon}
                </div>
                <div className="font-semibold text-[15px] tracking-tight">{opt.label}</div>
              </div>
              <div className="text-[12.5px] leading-snug text-[var(--text-muted)] pl-1">
                {opt.desc}
              </div>
              {isActive && (
                <div className="text-[10px] text-[var(--accent)] pl-1 pt-1 font-medium tracking-wider">CURRENT TRACK</div>
              )}
            </button>
          );
        })}
      </div>

      {stemFocus && (
        <div className="text-[11px] text-[var(--text-muted)] pt-1 border-t border-[var(--rule)]">
          One track at a time. Switch or end anytime. Built for paper-first focus sessions.
        </div>
      )}
    </Card>
  );
}
