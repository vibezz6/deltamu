// src/services/llmReview.ts
// LLM-powered note review and mentor services.
// Supports OpenRouter (default free models) + custom OpenAI-compatible gateways (e.g. gitlawb Opengateway for GLM 5.2).
// No paid subscription required. Configure via localStorage keys (see below).
// Key is optional for basic use (falls back to rules-based).

import type { NoteReview } from "@/curriculum/types";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
export const OPENROUTER_KEY = "learnv2_openrouter_key";
const LEGACY_OPENROUTER_KEY = "learnapp_openrouter_key";
const OPENROUTER_MODEL_KEY = "learnv2_openrouter_model";
const LEGACY_OPENROUTER_MODEL_KEY = "learnapp_openrouter_model";

// Custom gateway support (e.g. gitlawb Opengateway for GLM 5.2 or other powerful free models)
// Set these in localStorage for Thursday 24h free access etc:
//   learnv2_custom_base = "https://opengateway.gitlawb.com/v1"
//   learnv2_custom_key = "your-whitelisted-key"
//   learnv2_custom_model = "glm-5.2" (or whatever they provide; use "auto" for routing if supported)
const CUSTOM_BASE_KEY = "learnv2_custom_base";
const CUSTOM_KEY = "learnv2_custom_key";
const CUSTOM_MODEL_KEY = "learnv2_custom_model";

const DEFAULT_MODEL = "deepseek/deepseek-chat"; // Free tier. User models: step-3.7-flash , DeepSeek-V4-Flash etc. Set via localStorage "learnv2_openrouter_model" or env. Any OpenRouter free/open model works (no paid key required).

export function hasOpenRouterApiKey(): boolean {
  return !!getApiKey();
}

function getCustomBase(): string | null {
  try { return localStorage.getItem(CUSTOM_BASE_KEY); } catch { return null; }
}

function getCustomKey(): string | null {
  try { return localStorage.getItem(CUSTOM_KEY); } catch { return null; }
}

function getCustomModel(): string | null {
  try { return localStorage.getItem(CUSTOM_MODEL_KEY); } catch { return null; }
}

// Get API key from localStorage (prefers custom gateway if configured, else OpenRouter)
function getApiKey(): string | null {
  try {
    const customKey = getCustomKey();
    if (customKey) return customKey;
    return localStorage.getItem(OPENROUTER_KEY) || localStorage.getItem(LEGACY_OPENROUTER_KEY);
  } catch {
    return null;
  }
}

function getModel(): string {
  try {
    const customModel = getCustomModel();
    if (customModel) return customModel;
    return (
      localStorage.getItem(OPENROUTER_MODEL_KEY)
      || localStorage.getItem(LEGACY_OPENROUTER_MODEL_KEY)
      || DEFAULT_MODEL
    );
  } catch {
    return DEFAULT_MODEL;
  }
}

function getBaseUrl(): string {
  const customBase = getCustomBase();
  if (customBase) return customBase.replace(/\/$/, '') + '/chat/completions';
  return OPENROUTER_URL;
}

// Recommended free / open models on OpenRouter (no paid subscription):
// - deepseek/deepseek-chat          (DeepSeek-V3 / V4-Flash equivalent, very strong)
// - google/gemini-flash-1.5         (fast Gemini Flash)
// - step-3.7-flash or equivalent slug if available on your OpenRouter
// - meta-llama/llama-3.1-8b-instruct:free
// - qwen/qwen2.5-7b-instruct:free
//
// Set any with:
// localStorage.setItem("learnv2_openrouter_model", "deepseek/deepseek-chat");
// location.reload();
//
// For gitlawb Opengateway / GLM 5.2 (24h free powerful model):
// Once whitelisted:
// localStorage.setItem("learnv2_custom_base", "https://opengateway.gitlawb.com/v1");
// localStorage.setItem("learnv2_custom_key", "ogw_...");
// localStorage.setItem("learnv2_custom_model", "glm-5.2");  // or "auto"
// location.reload();
// Falls back gracefully if not set.

interface LLMConfig {
  model: string;
  apiKey: string;
  maxTokens: number;
  temperature: number;
}

function getConfig(): LLMConfig | null {
  const apiKey = getApiKey();
  if (!apiKey) return null;
  return {
    model: getModel(),
    apiKey,
    maxTokens: 2048,
    temperature: 0.3,
  };
}

function buildLLMRequestBody(
  config: LLMConfig,
  systemPrompt: string,
  userPrompt: string,
  includeJsonFormat: boolean,
): string {
  return JSON.stringify({
    model: config.model,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    max_tokens: config.maxTokens,
    temperature: config.temperature,
    ...(includeJsonFormat ? { response_format: { type: "json_object" } } : {}),
  });
}

async function sendLLMRequest(
  config: LLMConfig,
  systemPrompt: string,
  userPrompt: string,
  includeJsonFormat: boolean,
): Promise<Response> {
  const url = getBaseUrl();
  return fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${config.apiKey}`,
      "HTTP-Referer": "https://learnv2.app",
      "X-Title": "Learn v2",
    },
    body: buildLLMRequestBody(config, systemPrompt, userPrompt, includeJsonFormat),
  });
}

async function callLLM(systemPrompt: string, userPrompt: string): Promise<string | null> {
  const config = getConfig();
  if (!config) return null;

  try {
    let res = await sendLLMRequest(config, systemPrompt, userPrompt, true);

    if (res.status === 400) {
      res = await sendLLMRequest(config, systemPrompt, userPrompt, false);
    }

    if (!res.ok) {
      console.warn(`LLM API error: ${res.status}`);
      return null;
    }

    const data = await res.json();
    return data.choices?.[0]?.message?.content || null;
  } catch (err) {
    console.warn("LLM API call failed:", err);
    return null;
  }
}

// Parse JSON from LLM response, handling potential markdown code blocks
function parseJSON<T>(text: string): T | null {
  try {
    // Try direct parse first
    return JSON.parse(text) as T;
  } catch {
    // Try extracting from markdown code block
    const match = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (match) {
      try {
        return JSON.parse(match[1].trim()) as T;
      } catch { /* fall through */ }
    }
    // Try finding the first { ... } block
    const braceMatch = text.match(/\{[\s\S]*\}/);
    if (braceMatch) {
      try {
        return JSON.parse(braceMatch[0]) as T;
      } catch { /* fall through */ }
    }
    return null;
  }
}

// --- Note Review ---

const REVIEW_SYSTEM_PROMPT = `You are an expert educational tutor reviewing a student's guided notes for a lesson. Analyze their responses and provide constructive, encouraging feedback.

Return a JSON object with this exact structure:
{
  "score": <number 0-100>,
  "strengths": ["<string>", ...],
  "gaps": ["<string>", ...],
  "suggestions": ["<string>", ...],
  "deeperQuestions": ["<string>", ...]
}

Guidelines:
- score: 0-100 based on coverage, depth, and understanding shown
- strengths: 2-4 specific things the student did well (be specific, reference their actual content)
- gaps: 1-3 key concepts from the lesson that weren't addressed or were unclear
- suggestions: 1-3 actionable suggestions for improvement
- deeperQuestions: 2-3 thought-provoking questions to deepen understanding
- Be encouraging but honest
- Reference specific content from their notes when possible
- Keep each item concise (1-2 sentences)`;

export async function generateLLMReview(
  responses: Record<string, string>,
  keyConcepts: string[],
  lessonName: string,
): Promise<NoteReview | null> {
  const userPrompt = `Lesson: ${lessonName}
Key concepts: ${keyConcepts.join(", ")}

Student's guided notes:
${Object.entries(responses)
  .filter(([, v]) => v.trim())
  .map(([k, v]) => `**${k}:**\n${v}`)
  .join("\n\n")}

Please review these notes and provide feedback in the specified JSON format.`;

  const response = await callLLM(REVIEW_SYSTEM_PROMPT, userPrompt);
  if (!response) return null;

  interface LLReviewOutput {
    score: number;
    strengths: string[];
    gaps: string[];
    suggestions: string[];
    deeperQuestions: string[];
  }

  const parsed = parseJSON<LLReviewOutput>(response);
  if (!parsed) return null;

  return {
    score: Math.min(100, Math.max(0, parsed.score || 0)),
    strengths: parsed.strengths || [],
    gaps: parsed.gaps || [],
    suggestions: parsed.suggestions || [],
    deeperQuestions: parsed.deeperQuestions || [],
    generatedAt: Date.now(),
    completedAt: null,
  };
}

// --- Mentor Questions ---

const MENTOR_SYSTEM_PROMPT = `You are an expert educational mentor creating quiz questions for a student. Based on the lesson's key concepts, generate 5 thoughtful questions that test understanding (not just recall).

Return a JSON object with this exact structure:
{
  "questions": [
    "<question 1>",
    "<question 2>",
    "<question 3>",
    "<question 4>",
    "<question 5>"
  ]
}

Guidelines:
- Questions should test conceptual understanding, not just memorization
- Mix of question types: explanation, application, connection-making, critical thinking
- Questions should be answerable in 2-4 sentences
- Progress from foundational to more advanced
- Be specific to the concepts provided
- Avoid yes/no questions`;

export async function generateLLMMentorQuestions(
  keyConcepts: string[],
  lessonName: string,
): Promise<string[] | null> {
  const userPrompt = `Lesson: ${lessonName}
Key concepts: ${keyConcepts.join(", ")}

Generate 5 mentor quiz questions that test deep understanding of these concepts.`;

  const response = await callLLM(MENTOR_SYSTEM_PROMPT, userPrompt);
  if (!response) return null;

  interface LLMentorOutput {
    questions: string[];
  }

  const parsed = parseJSON<LLMentorOutput>(response);
  if (!parsed || !Array.isArray(parsed.questions)) return null;

  return parsed.questions.slice(0, 5);
}

// --- Answer Evaluation ---

const EVAL_SYSTEM_PROMPT = `You are an expert educational mentor evaluating a student's answer to a quiz question. Provide brief, encouraging feedback and rate the quality.

Return a JSON object with this exact structure:
{
  "feedback": "<1-2 sentence feedback>",
  "quality": "<one of: too-short | good-start | solid | excellent>"
}

Guidelines:
- too-short: Answer is < 10 words or shows minimal effort
- good-start: Answer shows some understanding but needs more depth
- solid: Answer demonstrates good understanding with relevant details
- excellent: Answer shows deep understanding, uses examples, makes connections
- Be encouraging — even for weak answers, find something positive
- Keep feedback to 1-2 sentences max`;

export async function evaluateLLMAnswer(
  question: string,
  answer: string,
): Promise<{ feedback: string; quality: "too-short" | "good-start" | "solid" | "excellent" } | null> {
  const userPrompt = `Question: ${question}

Student's answer: ${answer}

Evaluate this answer and provide feedback in the specified JSON format.`;

  const response = await callLLM(EVAL_SYSTEM_PROMPT, userPrompt);
  if (!response) return null;

  interface LLMEvalOutput {
    feedback: string;
    quality: "too-short" | "good-start" | "solid" | "excellent";
  }

  const parsed = parseJSON<LLMEvalOutput>(response);
  if (!parsed) return null;

  const quality = ["too-short", "good-start", "solid", "excellent"].includes(parsed.quality)
    ? parsed.quality
    : "good-start";

  return { feedback: parsed.feedback, quality };
}

// --- SAT Pretest rationale review (post-completion only) ---

export interface PretestRationaleReviewInput {
  skill: string;
  section: "math" | "rw";
  domain: string;
  prompt: string;
  choices: { id: string; text: string }[];
  selectedChoiceId: string;
  correctChoiceId: string;
  studentRationale: string;
  explanation: string;
}

export interface SatPretestRationaleReview {
  feedback: string;
  misconception: string | null;
  studyTip: string;
}

const PRETEST_RATIONALE_SYSTEM_PROMPT = `You are an SAT study coach reviewing a completed diagnostic item. The student already submitted their answer and rationale and can see the correct answer.

Return JSON only:
{
  "feedback": "<2-3 sentences on their reasoning quality>",
  "misconception": "<one short phrase for the likely error, or null if unclear>",
  "studyTip": "<one concrete next step tied to the skill, not generic motivation>"
}

Rules:
- Be encouraging but direct; reference their actual rationale text.
- Do not suggest they are taking the test right now — this is a post-mortem review.
- Do not invent official SAT score predictions.
- studyTip should point to a practice habit (e.g. redo similar problems, check sign rules) not "study harder."
- Keep misconception null if the miss was a careless slip with sound reasoning.`;

export async function generateLLMPretestRationaleReview(
  input: PretestRationaleReviewInput,
): Promise<SatPretestRationaleReview | null> {
  const selected = input.choices.find((choice) => choice.id === input.selectedChoiceId)?.text ?? input.selectedChoiceId;
  const correct = input.choices.find((choice) => choice.id === input.correctChoiceId)?.text ?? input.correctChoiceId;

  const userPrompt = `Section: ${input.section === "math" ? "Math" : "Reading & Writing"}
Domain: ${input.domain}
Skill: ${input.skill}

Question: ${input.prompt}

Choices: ${input.choices.map((choice) => `${choice.id}) ${choice.text}`).join(" | ")}

Student selected: ${input.selectedChoiceId} (${selected})
Correct answer: ${input.correctChoiceId} (${correct})

Student rationale (their words): ${input.studentRationale}

Lesson explanation: ${input.explanation}

Review their thinking and return the JSON object.`;

  const response = await callLLM(PRETEST_RATIONALE_SYSTEM_PROMPT, userPrompt);
  if (!response) return null;

  interface LLPretestOutput {
    feedback: string;
    misconception: string | null;
    studyTip: string;
  }

  const parsed = parseJSON<LLPretestOutput>(response);
  if (!parsed?.feedback?.trim() || !parsed.studyTip?.trim()) return null;

  return {
    feedback: parsed.feedback.trim(),
    misconception: parsed.misconception?.trim() || null,
    studyTip: parsed.studyTip.trim(),
  };
}
