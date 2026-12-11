"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useOptionalDeltaMuContext } from "@/features/deltamu/DeltaMuContext";
import {
  DOMAIN_LABELS,
  KNOWLEDGE_GRAPH,
  TIER_LABELS,
} from "@/features/deltamu/graph";
import type { KnowledgeNode } from "@/features/deltamu/types";
import { createInitialState } from "@/features/deltamu/mastery";
import {
  computeFogSummary,
  getUnlockHint,
  type NodeVisibility,
} from "@/features/deltamu/unlocks";
import { applyThemeClass, storeTheme } from "@/lib/theme/theme";
import { cn } from "@/lib/cn";

const TIER_ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"] as const;

const VISIBILITY_LABEL: Record<NodeVisibility, string> = {
  mastered: "Mastered",
  frontier: "Frontier",
  "next-wave": "Next wave",
  sealed: "Sealed",
};

interface ConceptItem {
  kind: "concept";
  id: string;
  node: KnowledgeNode;
  visibility: NodeVisibility;
  score: number;
}

interface ActionItem {
  kind: "action";
  id: string;
  title: string;
  hint: string;
  score: number;
  run: () => void;
}

type PaletteItem = ConceptItem | ActionItem;

function isSubsequence(needle: string, haystack: string): boolean {
  let at = 0;
  for (const char of haystack) {
    if (char === needle[at]) at += 1;
    if (at >= needle.length) return true;
  }
  return needle.length === 0;
}

/** Lightweight fuzzy score: exact prefix beats substring beats subsequence. */
function fuzzyScore(query: string, fields: readonly string[]): number {
  const needle = query.trim().toLowerCase().replace(/\s+/g, " ");
  if (!needle) return 0;
  let best = -1;
  for (const field of fields) {
    const haystack = field.toLowerCase();
    if (haystack.startsWith(needle)) best = Math.max(best, 100);
    else if (haystack.includes(needle)) best = Math.max(best, 60 - haystack.indexOf(needle));
    else if (isSubsequence(needle.replace(/ /g, ""), haystack.replace(/ /g, ""))) {
      best = Math.max(best, 10);
    }
  }
  if (best >= 0) return best;
  const tokens = needle.split(" ").filter(Boolean);
  if (tokens.length > 1 && tokens.every((token) => fields.some((f) => f.toLowerCase().includes(token)))) {
    return 5;
  }
  return -1;
}

function toggleThemePersisted(): void {
  const currentlyDark = document.documentElement.classList.contains("dark");
  const next = currentlyDark ? "light" : "dark";
  applyThemeClass(next);
  storeTheme(next);
}

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const context = useOptionalDeltaMuContext();
  const state = context?.state ?? createInitialState(0);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const rowRefs = useRef(new Map<number, HTMLLIElement>());

  const close = () => onOpenChange(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpenChange(!open);
        return;
      }
      if (open && event.key === "Escape") {
        event.preventDefault();
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      inputRef.current?.focus();
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const fog = computeFogSummary(state.mastery);
    const nextFrontier =
      KNOWLEDGE_GRAPH.filter((node) => fog.byNode[node.id] === "frontier").sort(
        (a, b) => a.tier - b.tier,
      )[0] ?? null;

    const actions: ActionItem[] = [
      {
        kind: "action",
        id: "action-next-frontier",
        title: "Launch Next Frontier",
        hint: nextFrontier ? nextFrontier.title : "Today's Feed",
        score: 0,
        run: () => router.push(nextFrontier ? `/session/${nextFrontier.id}` : "/today"),
      },
      {
        kind: "action",
        id: "action-review",
        title: "Start Review Flight",
        hint: "/review",
        score: 0,
        run: () => router.push("/review"),
      },
      {
        kind: "action",
        id: "action-universe",
        title: "Open Universe",
        hint: "/map?view=universe",
        score: 0,
        run: () => router.push("/map?view=universe"),
      },
      {
        kind: "action",
        id: "action-skill-tree",
        title: "Open Skill Tree",
        hint: "/map?view=tree",
        score: 0,
        run: () => router.push("/map?view=tree"),
      },
      {
        kind: "action",
        id: "action-mentor",
        title: "Open AI Mentor",
        hint: "/mentor",
        score: 0,
        run: () => router.push("/mentor"),
      },
      {
        kind: "action",
        id: "action-theme",
        title: "Toggle Light / Dark Theme",
        hint: "Warm Atelier Paper / Obsidian Monolith",
        score: 0,
        run: toggleThemePersisted,
      },
    ];

    const searching = query.trim().length > 0;
    const scoredActions = actions
      .map((action) => ({
        ...action,
        score: searching ? fuzzyScore(query, [action.title, action.hint]) : 0,
      }))
      .filter((action) => !searching || action.score >= 0)
      .sort((a, b) => b.score - a.score);

    const scoredConcepts: ConceptItem[] = KNOWLEDGE_GRAPH.map((node) => ({
      kind: "concept" as const,
      id: `concept-${node.id}`,
      node,
      visibility: fog.byNode[node.id] ?? "sealed",
      score: searching
        ? fuzzyScore(query, [
            node.title,
            node.shortTitle,
            node.id,
            TIER_LABELS[node.tier].title,
            DOMAIN_LABELS[node.domain],
          ])
        : 0,
    }))
      .filter((item) => !searching || item.score >= 0)
      .sort((a, b) => b.score - a.score || a.node.tier - b.node.tier)
      .slice(0, searching ? 20 : KNOWLEDGE_GRAPH.length);

    return [...scoredActions, ...scoredConcepts];
  }, [query, router, state.mastery]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    rowRefs.current.get(activeIndex)?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, open]);

  if (!open) return null;

  const execute = (item: PaletteItem) => {
    close();
    if (item.kind === "action") {
      item.run();
      return;
    }
    if (item.visibility === "sealed") {
      router.push("/map?view=universe");
      return;
    }
    router.push(`/session/${item.node.id}`);
  };

  const onInputKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (items.length > 0) setActiveIndex((prev) => (prev + 1) % items.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (items.length > 0) {
        setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
      }
    } else if (event.key === "Enter") {
      event.preventDefault();
      const item = items[activeIndex];
      if (item) execute(item);
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  };

  const actionItems = items.filter((item) => item.kind === "action");
  const conceptItems = items.filter((item) => item.kind === "concept");

  const renderItem = (item: PaletteItem, index: number) => {
    const active = index === activeIndex;
    const rowClass = cn(
      "flex min-w-0 items-center gap-2 border-l-2 px-3 py-2.5",
      active
        ? "border-[var(--accent)] bg-[var(--surface-2)]"
        : "border-transparent bg-transparent",
    );
    const linkClass =
      "inline-flex min-h-11 shrink-0 items-center px-1.5 text-xs font-medium text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]";
    if (item.kind === "action") {
      return (
        <li
          key={item.id}
          ref={(el) => {
            if (el) rowRefs.current.set(index, el);
            else rowRefs.current.delete(index);
          }}
          data-palette-index={index}
          data-active={active ? "true" : undefined}
          aria-current={active ? "true" : undefined}
          className={rowClass}
          onMouseEnter={() => setActiveIndex(index)}
        >
          <button
            type="button"
            id={`palette-item-${item.id}`}
            data-active={active ? "true" : undefined}
            aria-current={active ? "true" : undefined}
            onClick={() => execute(item)}
            className="flex min-w-0 flex-1 items-center gap-3 text-left outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            <span className="min-w-0 flex-1 break-words text-sm text-[var(--ink)]">{item.title}</span>
            <span className="shrink-0 truncate font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--muted)]">
              {item.hint}
            </span>
          </button>
        </li>
      );
    }
    const { node, visibility } = item;
    if (visibility === "sealed") {
      return (
        <li
          key={item.id}
          ref={(el) => {
            if (el) rowRefs.current.set(index, el);
            else rowRefs.current.delete(index);
          }}
          data-palette-index={index}
          data-active={active ? "true" : undefined}
          aria-current={active ? "true" : undefined}
          className={rowClass}
          onMouseEnter={() => setActiveIndex(index)}
        >
          <button
            type="button"
            id={`palette-item-${item.id}`}
            data-active={active ? "true" : undefined}
            aria-current={active ? "true" : undefined}
            onClick={() => execute(item)}
            className="flex min-w-0 flex-1 items-center gap-3 text-left outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            <span className="min-w-0 flex-1">
              <span className="block break-words text-sm text-[var(--muted)]">
                Sealed topic · Tier {TIER_ROMAN[node.tier]}
              </span>
              <span className="block break-words text-xs text-[var(--muted)]">
                {getUnlockHint(node.id, state.mastery)}
              </span>
            </span>
            <span className="shrink-0 border border-[var(--hairline)] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">
              Sealed
            </span>
          </button>
        </li>
      );
    }
    return (
      <li
        key={item.id}
        ref={(el) => {
          if (el) rowRefs.current.set(index, el);
          else rowRefs.current.delete(index);
        }}
        data-palette-index={index}
        data-active={active ? "true" : undefined}
        aria-current={active ? "true" : undefined}
        className={rowClass}
        onMouseEnter={() => setActiveIndex(index)}
      >
        <button
          type="button"
          id={`palette-item-${item.id}`}
          data-active={active ? "true" : undefined}
          aria-current={active ? "true" : undefined}
          onClick={() => execute(item)}
          className="flex min-w-0 flex-1 items-center gap-3 text-left outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
        >
          <span className="min-w-0 flex-1">
            <span className="block break-words text-sm text-[var(--ink)]">{node.title}</span>
            <span className="block break-words text-xs text-[var(--muted)]">
              {TIER_LABELS[node.tier].title}
            </span>
          </span>
          <span className="tabular shrink-0 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--accent)]">
            {VISIBILITY_LABEL[visibility]}
          </span>
          <span aria-hidden className="shrink-0 text-sm text-[var(--accent)]">
            →
          </span>
        </button>
        <Link
          href={`/notebook?node=${node.id}`}
          className={linkClass}
        >
          Codex
        </Link>
        <Link
          href={`/mentor?node=${node.id}&topic=${node.id}`}
          className={linkClass}
        >
          Mentor
        </Link>
      </li>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-[7vh]">
      <button
        type="button"
        aria-label="Close command palette"
        onClick={close}
        className="absolute inset-0 cursor-default bg-[color-mix(in_srgb,var(--bg)_72%,transparent)]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="relative w-full min-w-0 max-w-xl border border-[var(--hairline)] bg-[var(--surface)]"
      >
        <div className="flex items-center gap-2 border-b border-[var(--hairline)] px-3 focus-within:border-[var(--accent)]">
          <Search className="h-4 w-4 shrink-0 text-[var(--muted)]" aria-hidden />
          <input
            ref={inputRef}
            type="text"
            role="searchbox"
            aria-label="Search commands and concepts"
            aria-activedescendant={
              items[activeIndex] ? `palette-item-${items[activeIndex]!.id}` : undefined
            }
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onInputKeyDown}
            placeholder="Search topics, actions…"
            className="min-h-12 min-w-0 flex-1 bg-transparent text-sm text-[var(--ink)] outline-none ring-0 placeholder:text-[var(--muted)] focus:outline-none focus:ring-0 focus-visible:outline-none"
          />
          <kbd className="shrink-0 border border-[var(--hairline)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--muted)]">
            ESC
          </kbd>
        </div>

        <div className="max-h-[55vh] overflow-y-auto">
          {actionItems.length > 0 ? (
            <div>
              <p className="px-3 pb-1 pt-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                Quick actions
              </p>
              <ul>{actionItems.map((item) => renderItem(item, items.indexOf(item)))}</ul>
            </div>
          ) : null}
          {conceptItems.length > 0 ? (
            <div>
              <p className="px-3 pb-1 pt-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                Math concepts
              </p>
              <ul>{conceptItems.map((item) => renderItem(item, items.indexOf(item)))}</ul>
            </div>
          ) : null}
          {items.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-[var(--muted)]">No matches</p>
          ) : null}
        </div>

        <p className="border-t border-[var(--hairline)] px-3 py-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">
          Arrow keys navigate · Enter opens · Esc closes
        </p>
      </div>
    </div>
  );
}
