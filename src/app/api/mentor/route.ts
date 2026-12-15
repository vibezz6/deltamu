import { NextResponse } from "next/server";
import {
  answerMentorQuery,
  MENTOR_QUESTION_MAX,
  parseMentorMode,
  type MentorQueryResult,
  type MentorStyleMode,
} from "@/features/deltamu/mentorEngine";
import { createInitialState } from "@/features/deltamu/mastery";
import { parseDeltaMuBackupJson } from "@/features/deltamu/storage";
import type { DeltaMuState } from "@/features/deltamu/types";

export const dynamic = "force-dynamic";
const GATEWAY_URL = "https://ai-gateway.vercel.sh/v1/chat/completions";
const GATEWAY_TIMEOUT_MS = 6000;

type MentorResponse = Omit<MentorQueryResult, "mode"> & {
  mode: "deterministic" | "gateway";
};

function readState(value: unknown): DeltaMuState {
  const parsed = parseDeltaMuBackupJson(value);
  return parsed ?? createInitialState();
}

function readGatewayText(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const choices = (payload as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || !choices[0] || typeof choices[0] !== "object") return null;
  const content = (choices[0] as { message?: { content?: unknown } }).message?.content;
  if (typeof content === "string") return content.trim();
  if (!Array.isArray(content)) return null;
  const text = content
    .map((part) => {
      if (!part || typeof part !== "object" || !("text" in part)) return "";
      const value = (part as { text?: unknown }).text;
      return typeof value === "string" ? value : "";
    })
    .join("")
    .trim();
  return text || null;
}

function safeEnhancement(text: string): string | null {
  const reply = text.trim();
  if (!reply || reply.length > 2000) return null;
  // Allow balanced inline $...$ math; only reject unbalanced stray $ delimiters.
  const dollarCount = (reply.match(/\$/g) ?? []).length;
  if (dollarCount % 2 !== 0) return null;
  return reply;
}

function gatewaySystemPrompt(mentorMode?: MentorStyleMode): string {
  const guard =
    "Do not add facts, node ids, or formulas that are not in the source. Stay under 120 words.";
  if (mentorMode === "socratic") {
    return `You are a math mentor in Socratic mode. Rewrite the grounded reply as one calm question that points at the idea without giving the final answer. ${guard}`;
  }
  if (mentorMode === "walkthrough") {
    return `You are a math mentor in walkthrough mode. Rewrite the grounded reply as a short ordered sequence of moves. ${guard}`;
  }
  if (mentorMode === "diagnose") {
    return `You are a math mentor in diagnosis mode. Rewrite the grounded reply so it names the slip and the repair. ${guard}`;
  }
  if (mentorMode === "quiz") {
    return `You are a math mentor in quiz mode. Rewrite the grounded reply as one check question and do not reveal the answer. ${guard}`;
  }
  return `You are a math mentor. Rewrite the grounded reply in a calm, short voice. ${guard}`;
}

async function maybeEnhance(
  result: MentorQueryResult,
  question: string,
  mentorMode?: MentorStyleMode,
): Promise<MentorResponse> {
  const key = process.env.AI_GATEWAY_API_KEY;
  if (!key) return result;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GATEWAY_TIMEOUT_MS);
  try {
    const response = await fetch(GATEWAY_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: gatewaySystemPrompt(mentorMode),
          },
          {
            role: "user",
            content: JSON.stringify({
              question,
              mentorMode: mentorMode ?? "default",
              reply: result.reply,
              citedNodes: result.citedNodes,
            }),
          },
        ],
      }),
    });
    if (!response.ok) return result;
    const reply = safeEnhancement(readGatewayText(await response.json()) ?? "");
    if (!reply) return result;
    return { ...result, reply, mode: "gateway" };
  } catch {
    return result;
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Expected a JSON body." }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ ok: false, error: "Expected a JSON body." }, { status: 400 });
  }

  const rawQuestion = (body as { question?: unknown }).question;
  if (typeof rawQuestion !== "string" || rawQuestion.trim().length === 0) {
    return NextResponse.json({ ok: false, error: "Question is required." }, { status: 400 });
  }

  const question = rawQuestion.trim().slice(0, MENTOR_QUESTION_MAX);
  const record = body as { state?: unknown; mentorMode?: unknown; pinnedNodeId?: unknown };
  const state = readState(record.state);
  const mentorMode = parseMentorMode(record.mentorMode);
  const pinnedNodeId = typeof record.pinnedNodeId === "string" ? record.pinnedNodeId : undefined;
  const deterministic = answerMentorQuery({ question, state, mentorMode, pinnedNodeId });
  const result = await maybeEnhance(deterministic, question, mentorMode);
  return NextResponse.json({ ok: true, ...result });
}
