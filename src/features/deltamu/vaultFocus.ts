import { getFrontierNodes } from "./graph";
import { retrievability } from "./mastery";
import { getDueReviewNodes } from "./taskFeed";
import type { DeltaMuState, KnowledgeNode, NodeMastery } from "./types";

const DAY_MS = 86_400_000;

export interface VaultNextPick {
  kind: "diagnostic" | "node" | "none";
  nodeId: string | null;
}

/** Next vault spotlight: placement, then the weakest due review, then the frontier. */
export function pickVaultNext(state: DeltaMuState, now = Date.now()): VaultNextPick {
  const masteredCount = Object.values(state.mastery).filter((record) => record.status === "mastered").length;
  if (!state.diagnosticCompletedAt && masteredCount < 3) {
    return { kind: "diagnostic", nodeId: null };
  }

  const due = getDueReviewNodes(state, now);
  if (due.length > 0) {
    return { kind: "node", nodeId: due[0]!.node.id };
  }

  const frontier = getFrontierNodes(state.mastery);
  if (frontier.length > 0) {
    return { kind: "node", nodeId: frontier[0]!.id };
  }

  return { kind: "none", nodeId: null };
}

/** FIRe freshness for a mastered topic. Null until the topic is mastered. */
export function freshnessLabel(mastery: NodeMastery | undefined, now = Date.now()): string | null {
  if (!mastery || mastery.status !== "mastered") return null;

  const score = retrievability(mastery, now);
  const pct = Math.round(score * 100);
  const isDue = score < 0.78 || (mastery.dueAt !== null && mastery.dueAt <= now);
  if (isDue) return `Due · ${pct}%`;
  if (mastery.dueAt !== null) {
    const days = Math.max(1, Math.ceil((mastery.dueAt - now) / DAY_MS));
    return `Fresh · ${pct}% · ${days}d`;
  }
  return `Fresh · ${pct}%`;
}

function normalizeVaultText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Plain substring match on title, short title, and branch label. A blank query matches every topic. */
export function vaultQueryMatches(query: string, node: KnowledgeNode, domainLabel: string): boolean {
  const q = normalizeVaultText(query);
  if (q.length === 0) return true;
  return (
    normalizeVaultText(node.title).includes(q) ||
    normalizeVaultText(node.shortTitle).includes(q) ||
    normalizeVaultText(domainLabel).includes(q)
  );
}
