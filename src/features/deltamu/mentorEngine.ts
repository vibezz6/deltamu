import { splitMath } from "@/features/stem/desk/mathText";
import {
  DOMAIN_LABELS,
  getFrontierNodes,
  getNode,
  KNOWLEDGE_GRAPH,
} from "./graph";
import { createInitialState } from "./mastery";
import { activeMistakeSlips } from "./storage";
import { calculusTrackStats, getDueReviewNodes } from "./taskFeed";
import type { DeltaMuState, KnowledgeNode, MistakeSlip } from "./types";

export interface MentorBriefing {
  headline: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
}

export type MentorStyleMode = "socratic" | "walkthrough" | "diagnose" | "quiz";

export interface MentorQueryInput {
  question: string;
  state?: DeltaMuState;
  now?: number;
  mentorMode?: MentorStyleMode;
  pinnedNodeId?: string;
}

export interface MentorCitedNode {
  id: string;
  title: string;
  tier: number;
}

export interface MentorSuggestedAction {
  label: string;
  href: string;
}

export interface MentorQueryResult {
  reply: string;
  citedNodes: MentorCitedNode[];
  suggestedActions: MentorSuggestedAction[];
  mode: "deterministic";
  /** Raw KaTeX (no dollar delimiters) for the display well. Null when the topic has none. */
  formula?: string | null;
  /** Plain derivation lines. Dollar signs are stripped so a card never shows a raw `$`. */
  derivationSteps?: string[];
  mentorMode?: MentorStyleMode;
}

const MENTOR_MODES = new Set<MentorStyleMode>(["socratic", "walkthrough", "diagnose", "quiz"]);

export function parseMentorMode(value: unknown): MentorStyleMode | undefined {
  return typeof value === "string" && MENTOR_MODES.has(value as MentorStyleMode)
    ? (value as MentorStyleMode)
    : undefined;
}

const READABLE_TOKENS: Record<string, string> = {
  "\\times": "×",
  "\\cdot": "·",
  "\\pm": "±",
  "\\neq": "≠",
  "\\leq": "≤",
  "\\geq": "≥",
  "\\le": "≤",
  "\\ge": "≥",
  "\\sqrt": "√",
  "\\to": "→",
  "\\pi": "π",
  "\\infty": "∞",
};

/** Turn a worked-example line into journal text with no TeX delimiters or fraction mangling. */
export function readableMath(text: string): string {
  const withoutDisplay = text.replace(/\$\$([\s\S]*?)\$\$/g, (_, latex: string) => ` ${latex} `);
  const inlined = withoutDisplay.replace(/\$([^$]+)\$/g, (_, latex: string) => ` ${latex} `);
  let formatted = inlined
    .replace(/\\text\{([^}]*)\}/g, "$1")
    .replace(/\\(?:d|t)?frac\{([^{}]+)\}\{([^{}]+)\}/g, "($1)/($2)")
    .replace(/\\(?:d|t)?frac\{([^{}]+)\}\{([^{}]+)\}/g, "($1)/($2)")
    .replace(/\\sqrt\{([^{}]+)\}/g, "√($1)")
    .replace(/\\(?:leq|geq|times|cdot|neq|sqrt|pm|le|ge|to|pi|infty)(?![a-zA-Z])/g, (token) => READABLE_TOKENS[token] ?? "")
    .replace(/\\[a-zA-Z]+/g, "")
    .replace(/[{}$]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  // Simplify simple numeric fractions like (1)/(3) -> 1/3 for clean readability
  formatted = formatted.replace(/\(([a-zA-Z0-9]+)\)\/\(([a-zA-Z0-9]+)\)/g, "$1/$2");
  return formatted;
}

export const MENTOR_QUESTION_MAX = 1000;

const STOP = new Set([
  "a",
  "an",
  "the",
  "of",
  "to",
  "and",
  "in",
  "is",
  "my",
  "how",
  "do",
  "did",
  "i",
  "what",
  "why",
  "for",
  "on",
  "with",
  "me",
  "this",
  "that",
  "it",
  "about",
  "does",
  "can",
  "please",
  "when",
  "where",
  "which",
  "should",
  "keep",
  "from",
]);

/**
 * Keep balanced inline `$...$` for KaTeX. Display math and unmatched `$` drop,
 * so a card never ships a stray dollar.
 */
export function inlineMathCopy(text: string): string {
  return splitMath(text)
    .map((part) => {
      if (part.kind === "math") return part.display ? " " : `$${part.latex}$`;
      return part.value.replace(/\$/g, "");
    })
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

/** Drop TeX delimiters so mentor copy never ships a raw or unclosed `$`. */
export function toPlainMath(text: string): string {
  return text
    .replace(/\$\$[\s\S]*?\$\$/g, " ")
    .replace(/\$[^$]*\$/g, (chunk) => ` ${chunk.slice(1, -1)} `)
    .replace(/\$/g, "")
    .replace(/[{}]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function tokens(text: string): string[] {
  return toPlainMath(text)
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 2 && !STOP.has(word));
}

function compact(text: string): string {
  return toPlainMath(text).toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}

function overlap(left: string[], right: Set<string>): number {
  let count = 0;
  for (const word of left) {
    if (right.has(word)) count += 1;
  }
  return count;
}

function cite(node: KnowledgeNode): MentorCitedNode {
  return { id: node.id, title: node.title, tier: node.tier };
}

function actionFor(node: KnowledgeNode, state: DeltaMuState, slips: MistakeSlip[]): MentorSuggestedAction {
  const slip = slips.find((item) => item.nodeId === node.id);
  if (slip) {
    return { label: `Repair ${node.shortTitle}`, href: `/session/${node.id}` };
  }
  if (state.mastery[node.id]?.status === "mastered") {
    return { label: `Review ${node.shortTitle}`, href: `/session/${node.id}?mode=review` };
  }
  return { label: `Study ${node.shortTitle}`, href: `/session/${node.id}` };
}

function describeNode(node: KnowledgeNode): string {
  const example = node.workedExamples[0];
  const exampleBit = example
    ? ` One worked example is "${toPlainMath(example.title)}": ${toPlainMath(example.prompt)}`
    : "";
  return `${node.title} (Tier ${node.tier}, ${DOMAIN_LABELS[node.domain]}). ${toPlainMath(node.idea)}${exampleBit}`;
}

function derivationFor(node: KnowledgeNode | undefined): string[] {
  const steps = node?.workedExamples[0]?.steps ?? [];
  return steps
    .map((step) => readableMath(step))
    .filter((step) => step.length > 0)
    .slice(0, 3);
}

function styledReply(
  mentorMode: MentorStyleMode,
  top: KnowledgeNode | undefined,
  slipsByNode: Map<string, MistakeSlip>,
): string {
  const title = top?.title ?? "this topic";
  const idea = top ? readableMath(top.idea) : "";
  const steps = derivationFor(top);
  if (mentorMode === "socratic") {
    return toPlainMath(
      `What is ${title} really saying before any calculation? ${idea} Which phrase in that idea does the real work?`,
    );
  }
  if (mentorMode === "walkthrough") {
    const sequence = steps.length > 0 ? steps.join(" Then ") : idea;
    return toPlainMath(`Walk ${title} in order. ${sequence}`);
  }
  if (mentorMode === "diagnose") {
    const slip = top ? slipsByNode.get(top.id) : undefined;
    if (slip && top) {
      return toPlainMath(
        `Open slip on ${top.title}: ${slip.diagnosis} Repair that pattern, then try a fresh variation.`,
      );
    }
    return toPlainMath(
      `No open slip is logged on ${title}. Pressure-test this idea: ${idea || "pick the frontier topic and name the first move."}`,
    );
  }
  const prompt = top?.workedExamples[0]?.prompt;
  return toPlainMath(
    `Check question on ${title}: ${prompt ? readableMath(prompt) : idea} Work it, then ask for the walkthrough.`,
  );
}

export function generateMentorBriefing(
  state: DeltaMuState,
  now = Date.now(),
): MentorBriefing {
  const slips = activeMistakeSlips(state);
  const firstSlip = slips[0];
  if (firstSlip) {
    const node = getNode(firstSlip.nodeId);
    const title = node?.title ?? firstSlip.nodeId;
    const countLabel = slips.length === 1 ? "an open slip" : `${slips.length} open slips`;
    return {
      headline: "A named slip is still open",
      body: inlineMathCopy(
        `${title} still has ${countLabel}. ${firstSlip.diagnosis} Repair it before adding a new topic.`,
      ),
      ctaLabel: "Repair the slip",
      ctaHref: `/session/${firstSlip.nodeId}`,
    };
  }

  const due = getDueReviewNodes(state, now);
  const firstDue = due[0];
  if (firstDue) {
    const retention = Math.round(firstDue.retrievability * 100);
    return {
      headline: due.length === 1 ? "One review is due" : `${due.length} reviews are due`,
      body: `${firstDue.node.title} is the weakest memory right now, at about ${retention}% retention.`,
      ctaLabel: "Start review",
      ctaHref:
        due.length >= 2 ? "/session/review" : `/session/${firstDue.node.id}?mode=review`,
    };
  }

  const masteredCount = KNOWLEDGE_GRAPH.filter(
    (node) => state.mastery[node.id]?.status === "mastered",
  ).length;
  if (!state.diagnosticCompletedAt && masteredCount < 3) {
    return {
      headline: "Calibrate the frontier",
      body: "A short placement diagnostic skips topics you already own and opens the exact next lesson.",
      ctaLabel: "Start diagnostic",
      ctaHref: "/diagnostic",
    };
  }

  const frontier = getFrontierNodes(state.mastery);
  const next = frontier[0];
  if (next) {
    return {
      headline: `${next.title} is ready`,
      body: inlineMathCopy(`${DOMAIN_LABELS[next.domain]}, Tier ${next.tier}. ${next.idea}`),
      ctaLabel: "Open lesson",
      ctaHref: `/session/${next.id}`,
    };
  }

  if (masteredCount > 0) {
    return {
      headline: "The track is clear",
      body: "Nothing is due and no lesson is waiting. A mixed quiz keeps retrieval honest.",
      ctaLabel: "Mixed quiz",
      ctaHref: "/session/quiz",
    };
  }

  const first = KNOWLEDGE_GRAPH[0];
  return {
    headline: "Begin at the foundation",
    body: first ? inlineMathCopy(first.idea) : "Start with the first foundations topic.",
    ctaLabel: "Open lesson",
    ctaHref: first ? `/session/${first.id}` : "/today",
  };
}

export function answerMentorQuery(input: MentorQueryInput): MentorQueryResult {
  const now = input.now ?? Date.now();
  const state = input.state;
  const question = input.question.trim();
  const qCompact = compact(question);
  const qTokens = tokens(question);
  const calculusIntent = /\b(calculus|derivative|integral|limits?|readiness)\b/i.test(question);
  const slipIntent = /\b(slips?|mistakes?|wrong|repair)\b/i.test(question);
  const slips = state ? activeMistakeSlips(state) : [];
  const slipsByNode = new Map(slips.map((slip) => [slip.nodeId, slip]));

  const ranked = KNOWLEDGE_GRAPH.map((node) => {
    let score = 0;
    const idPhrase = node.id.replace(/-/g, " ");
    if (qCompact.includes(node.id) || (idPhrase.length > 2 && qCompact.includes(idPhrase))) {
      score += 120;
    }
    const title = compact(node.title);
    if (title.length > 3 && qCompact.includes(title)) score += 80;
    const shortTitle = compact(node.shortTitle);
    if (shortTitle.length > 3 && qCompact.includes(shortTitle)) score += 60;
    const domain = compact(DOMAIN_LABELS[node.domain]);
    if (domain.length > 3 && qCompact.includes(domain)) score += 18;
    score += overlap(qTokens, new Set(tokens(node.title))) * 10;
    score += overlap(qTokens, new Set(tokens(node.idea))) * 4;
    if (node.formula) score += overlap(qTokens, new Set(tokens(node.formula))) * 4;
    for (const example of node.workedExamples) {
      const exampleTitle = compact(example.title);
      if (exampleTitle.length > 6 && qCompact.includes(exampleTitle)) score += 50;
      score += overlap(qTokens, new Set(tokens(`${example.title} ${example.prompt}`))) * 3;
    }
    if (calculusIntent && node.domain === "calculus") score += 28;
    if (calculusIntent && node.calculusBridge) {
      score += overlap(qTokens, new Set(tokens(node.calculusBridge))) * 3;
    }
    const slip = slipsByNode.get(node.id);
    if (slip && slipIntent) score += 40;
    if (slip) score += overlap(qTokens, new Set(tokens(slip.diagnosis))) * 6;
    return { node, score };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.node.tier - b.node.tier || a.node.id.localeCompare(b.node.id));

  let chosen = ranked.slice(0, 3).map((item) => item.node);
  if (chosen.length === 0) {
    const frontier = state ? getFrontierNodes(state.mastery) : [];
    const fallback = frontier[0] ?? KNOWLEDGE_GRAPH[0];
    chosen = fallback ? [fallback] : [];
  }

  const pinned = input.pinnedNodeId ? getNode(input.pinnedNodeId) : undefined;
  if (pinned) {
    chosen = [pinned, ...chosen.filter((node) => node.id !== pinned.id)].slice(0, 3);
  }

  const citedNodes = chosen.map(cite);
  const top = chosen[0];
  const mentorMode = parseMentorMode(input.mentorMode);
  const parts: string[] = [];

  if (calculusIntent) {
    const track = calculusTrackStats(state ?? createInitialState(now));
    parts.push(
      `Calculus track: ${track.mastered} of ${track.total} topics mastered (${track.readinessPct}%).`,
    );
  }

  if (mentorMode) {
    parts.push(styledReply(mentorMode, top, slipsByNode));
  } else if (top && ranked.length > 0 && !pinned) {
    const names = chosen.map((node) => node.title).join(", ");
    parts.push(chosen.length > 1 ? `Closest topics: ${names}. ${describeNode(top)}` : describeNode(top));
  } else if (top && pinned) {
    parts.push(describeNode(top));
  } else if (top) {
    parts.push(`No graph topic matched that wording. The next open topic is ${describeNode(top)}`);
  } else {
    parts.push("The knowledge graph has no topic to cite for that question.");
  }

  if (top && !mentorMode) {
    const slip = slipsByNode.get(top.id);
    if (slip) {
      parts.push(`Open slip: ${toPlainMath(slip.diagnosis)}`);
    }
  }

  const reply = toPlainMath(parts.join(" "));
  const suggestedActions = chosen
    .slice(0, 3)
    .map((node) => actionFor(node, state ?? createInitialState(now), slips));

  return {
    reply,
    citedNodes,
    suggestedActions,
    mode: "deterministic",
    formula: top?.formula ?? null,
    derivationSteps: derivationFor(top),
    ...(mentorMode ? { mentorMode } : {}),
  };
}
