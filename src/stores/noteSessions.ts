// Notes 2.0 — Session store for guided note-taking, AI review, and mentor Q&A
// localStorage key: learnapp_note_sessions_v2

import type { NoteSession, NoteReview, MentorSession } from "@/curriculum/types";
import { notifyDataUpdated } from "@/lib/dataSync";
import { readJsonSafe, writeJson } from "@/lib/storageJson";
import { recordStudyActivity } from "@/lib/studyActivity";

const STORAGE_KEY = "learnapp_note_sessions_v2";

let sessionsCache: Record<string, NoteSession> | null = null;
let sessionsCacheRaw: string | null | undefined;
let cacheWired = false;

/** Drop in-memory cache after another tab writes note session storage. */
export function invalidateNoteSessionsCache(): void {
  sessionsCache = null;
  sessionsCacheRaw = undefined;
}

function wireNoteSessionsCacheInvalidation(): void {
  if (typeof window === "undefined" || cacheWired) return;
  cacheWired = true;
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY) invalidateNoteSessionsCache();
  });
}

export type SaveAllResult = boolean;

function isValidNoteSession(value: unknown): value is NoteSession {
  if (!value || typeof value !== "object") return false;
  const session = value as Record<string, unknown>;
  return (
    typeof session.nodeId === "string" &&
    typeof session.subjectId === "string" &&
    typeof session.responses === "object" &&
    session.responses !== null &&
    !Array.isArray(session.responses) &&
    typeof session.createdAt === "number" &&
    typeof session.updatedAt === "number"
  );
}

function isValidNoteSessionsMap(value: unknown): value is Record<string, NoteSession> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return Object.values(value).every(isValidNoteSession);
}

wireNoteSessionsCacheInvalidation();
const NOTES_ACTIVITY_DEBOUNCE_MS = 45_000;
const notesActivityTimers = new Map<string, ReturnType<typeof setTimeout>>();

function scheduleNotesActivityRecord(
  nodeId: string,
  subjectId: string,
  filled: number,
): void {
  const existing = notesActivityTimers.get(nodeId);
  if (existing) clearTimeout(existing);
  notesActivityTimers.set(
    nodeId,
    setTimeout(() => {
      notesActivityTimers.delete(nodeId);
      recordStudyActivity({
        type: "notes_updated",
        nodeId,
        subjectId,
        meta: { filled },
      });
    }, NOTES_ACTIVITY_DEBOUNCE_MS),
  );
}

function loadAll(): Record<string, NoteSession> {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (sessionsCache && raw === sessionsCacheRaw) return sessionsCache;

  const data = readJsonSafe(
    localStorage,
    STORAGE_KEY,
    {},
    isValidNoteSessionsMap,
  );
  let dirty = false;
  for (const [nodeId, session] of Object.entries(data)) {
    const migrated = migrateLegacyReviewCompletedAt(session);
    if (migrated !== session) {
      data[nodeId] = migrated;
      dirty = true;
    }
  }
  if (dirty) {
    saveAll(data);
    return data;
  }
  sessionsCache = data;
  sessionsCacheRaw = raw;
  return data;
}

/** Stamp completedAt on reviews saved before B292 when the user finished the flow. */
function migrateLegacyReviewCompletedAt(session: NoteSession): NoteSession {
  const review = session.review;
  if (!review || review.completedAt != null) return session;
  if (!review.generatedAt) return session;

  const mentor = session.mentorSession;
  if (mentor && !mentor.completedAt) {
    return session;
  }

  return {
    ...session,
    review: {
      ...review,
      completedAt: review.generatedAt,
    },
  };
}

function saveAll(data: Record<string, NoteSession>): SaveAllResult {
  const ok = writeJson(localStorage, STORAGE_KEY, data);
  if (ok) {
    sessionsCache = data;
    sessionsCacheRaw = localStorage.getItem(STORAGE_KEY);
    notifyDataUpdated();
  } else {
    invalidateNoteSessionsCache();
  }
  return ok;
}

export function getSession(nodeId: string): NoteSession | null {
  return loadAll()[nodeId] || null;
}

export function upsertSession(session: NoteSession) {
  const all = loadAll();
  all[session.nodeId] = session;
  saveAll(all);
}

export function updateResponses(nodeId: string, responses: Record<string, string>) {
  const all = loadAll();
  if (!all[nodeId]) return;
  all[nodeId].responses = { ...all[nodeId].responses, ...responses };
  all[nodeId].updatedAt = Date.now();
  saveAll(all);
  const merged = all[nodeId].responses;
  if (hasMinNotesContent(merged)) {
    scheduleNotesActivityRecord(
      nodeId,
      all[nodeId].subjectId,
      countFilledResponses(merged),
    );
  }
}

export const MIN_TAKEAWAYS = 1;
export const MAX_TAKEAWAYS = 5;
export const MIN_PROMPTS_FOR_REVIEW = 1;
export const TAKEAWAYS_RESPONSE_KEY = "takeaways";

export type NotesFlowView = "editor" | "review" | "mentor";

export function countFilledResponses(responses: Record<string, string>): number {
  return Object.values(responses).filter((v) => v.trim().length > 0).length;
}

/** Guided prompts only — excludes lesson takeaways from office-hours gates. */
export function countFilledPromptResponses(responses: Record<string, string>): number {
  return Object.entries(responses).filter(
    ([key, value]) => key !== TAKEAWAYS_RESPONSE_KEY && value.trim().length > 0,
  ).length;
}

export function hasMinNotesContent(
  responses: Record<string, string>,
  min = MIN_PROMPTS_FOR_REVIEW,
): boolean {
  return countFilledPromptResponses(responses) >= min;
}

export function canAccessReview(session: NoteSession | null): boolean {
  return !!session && hasMinNotesContent(session.responses);
}

export function canAccessMentor(session: NoteSession | null): boolean {
  return !!session?.review;
}

export function getInitialNotesView(nodeId: string): NotesFlowView {
  const session = getSession(nodeId);
  if (!canAccessReview(session)) return "editor";
  const mentor = session!.mentorSession;
  if (mentor && !mentor.completedAt && mentor.messages.length > 0) return "mentor";
  if (session!.review) return "review";
  return "review";
}

export function parseTakeaways(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export function formatTakeaways(bullets: string[]): string {
  return bullets.join("\n");
}

export function getTakeaways(nodeId: string): string {
  return getSession(nodeId)?.responses.takeaways ?? "";
}

export type SaveTakeawaysResult = { ok: true } | { ok: false; error: string };

export function saveTakeaways(
  nodeId: string,
  subjectId: string,
  text: string,
): SaveTakeawaysResult {
  const bullets = parseTakeaways(text);
  if (bullets.length < MIN_TAKEAWAYS) {
    return { ok: false, error: "Add at least one takeaway." };
  }
  if (bullets.length > MAX_TAKEAWAYS) {
    return { ok: false, error: "Maximum 5 takeaways." };
  }

  const normalized = formatTakeaways(bullets);
  const existing = getSession(nodeId);
  if (existing) {
    updateResponses(nodeId, { takeaways: normalized });
  } else {
    upsertSession({
      nodeId,
      subjectId,
      responses: { takeaways: normalized },
      review: null,
      mentorSession: null,
      tags: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  }
  return { ok: true };
}

export function saveReview(nodeId: string, review: NoteReview) {
  const all = loadAll();
  if (!all[nodeId]) return;
  const stamped: NoteReview = {
    ...review,
    completedAt: review.completedAt ?? Date.now(),
  };
  all[nodeId].review = stamped;
  all[nodeId].updatedAt = Date.now();
  saveAll(all);
  recordStudyActivity({
    type: "notes_review_done",
    nodeId,
    subjectId: all[nodeId].subjectId,
    meta: { score: stamped.score },
  });
}

export function saveMentorSession(nodeId: string, mentor: MentorSession) {
  const all = loadAll();
  if (!all[nodeId]) return;
  all[nodeId].mentorSession = mentor;
  all[nodeId].updatedAt = Date.now();
  saveAll(all);
  if (mentor.completedAt) {
    recordStudyActivity({
      type: "mentor_completed",
      nodeId,
      subjectId: all[nodeId].subjectId,
    });
  }
}

export function clearMentorSession(nodeId: string) {
  const all = loadAll();
  if (!all[nodeId]) return;
  all[nodeId].mentorSession = null;
  all[nodeId].updatedAt = Date.now();
  saveAll(all);
}

export function deleteSession(nodeId: string) {
  const all = loadAll();
  delete all[nodeId];
  saveAll(all);
}

export function getAllSessions(): NoteSession[] {
  return Object.values(loadAll()).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function getSessionsNeedingReview(): NoteSession[] {
  return getAllSessions().filter(s => s.review && !s.review.completedAt);
}

export function getTotalSessionCount(): number {
  return Object.keys(loadAll()).length;
}

// Generate AI review — tries LLM first, falls back to heuristic
export async function generateReviewAsync(
  nodeId: string,
  responses: Record<string, string>,
  keyConcepts: string[],
  lessonName: string,
): Promise<NoteReview> {
  // Try LLM first
  try {
    const { generateLLMReview } = await import("@/services/llmReview");
    const llmReview = await generateLLMReview(responses, keyConcepts, lessonName);
    if (llmReview) {
      // Save to session
      const all = loadAll();
      if (all[nodeId]) {
        all[nodeId].review = llmReview;
        all[nodeId].updatedAt = Date.now();
        saveAll(all);
      }
      return llmReview;
    }
  } catch { /* fall through to heuristic */ }

  // Fallback to heuristic
  return generateReview(nodeId, responses, keyConcepts);
}

// Generate mentor questions — tries LLM first, falls back to template
export async function generateMentorQuestionsAsync(
  keyConcepts: string[],
  lessonName: string,
): Promise<string[]> {
  try {
    const { generateLLMMentorQuestions } = await import("@/services/llmReview");
    const llmQuestions = await generateLLMMentorQuestions(keyConcepts, lessonName);
    if (llmQuestions && llmQuestions.length > 0) return llmQuestions;
  } catch { /* fall through */ }

  return generateMentorQuestions(keyConcepts);
}

// Evaluate mentor answer — tries LLM first, falls back to heuristic
export async function evaluateMentorAnswerAsync(
  question: string,
  answer: string,
): Promise<{ feedback: string; quality: "too-short" | "good-start" | "solid" | "excellent" }> {
  try {
    const { evaluateLLMAnswer } = await import("@/services/llmReview");
    const llmEval = await evaluateLLMAnswer(question, answer);
    if (llmEval) return llmEval;
  } catch { /* fall through */ }

  return evaluateMentorAnswer(answer);
}

// --- Synchronous fallbacks (original implementations) ---

// Generate AI review from content analysis (heuristic fallback)
export function generateReview(
  nodeId: string,
  responses: Record<string, string>,
  keyConcepts: string[]
): NoteReview {
  const all = loadAll();
  const session = all[nodeId];

  const responseCount = Object.values(responses).filter(v => v.trim().length > 0).length;
  const totalWords = Object.values(responses).reduce((sum, v) => sum + v.trim().split(/\s+/).filter(Boolean).length, 0);

  // Detect covered concepts
  const allText = Object.values(responses).join(" ").toLowerCase();
  const covered: string[] = [];
  const missing: string[] = [];
  for (const concept of keyConcepts) {
    const lower = concept.toLowerCase();
    if (allText.includes(lower) || allText.includes(lower.replace(/[^a-z0-9]/g, " "))) {
      covered.push(concept);
    } else {
      missing.push(concept);
    }
  }

  // Score: 0-100 based on coverage depth
  let score = 0;
  score += Math.min(40, responseCount * 10); // up to 40pts for filling prompts
  score += Math.min(30, Math.floor(totalWords / 10)); // up to 30pts for depth
  score += Math.min(30, covered.length * 10); // up to 30pts for concept coverage
  score = Math.min(100, score);

  const strengths: string[] = [];
  const gaps: string[] = [];
  const suggestions: string[] = [];
  const deeperQuestions: string[] = [];

  if (responseCount >= 5) strengths.push("Thorough engagement with guided prompts");
  else if (responseCount >= 3) strengths.push("Good engagement with most prompts");
  else gaps.push("Several prompts are still unanswered — try filling them in");

  if (totalWords > 200) strengths.push("Detailed written responses show deep thinking");
  else if (totalWords > 80) strengths.push("Solid written responses");
  else gaps.push("Responses are brief — try elaborating more");

  if (covered.length > 0) strengths.push(`Demonstrates understanding of: ${covered.slice(0, 3).join(", ")}`);
  if (missing.length > 0) {
    gaps.push(`Key concepts not yet addressed: ${missing.slice(0, 3).join(", ")}`);
    suggestions.push(`Revisit: ${missing[0]}`);
  }

  if (score >= 80) {
    suggestions.push("Great work! Try the Mentor Quiz to test retention");
    deeperQuestions.push("How would you explain this to someone who's never seen it before?");
  } else if (score >= 50) {
    suggestions.push("Review the lesson and fill in any gaps in your notes");
    deeperQuestions.push("What's the most confusing part of this lesson?");
  } else {
    suggestions.push("Re-read the lesson and try the guided prompts again");
    deeperQuestions.push("What's the main idea of this lesson in your own words?");
  }

  // Build concept-specific questions
  for (const concept of keyConcepts.slice(0, 3)) {
    deeperQuestions.push(`How does "${concept}" connect to what you already know?`);
  }

  const review: NoteReview = {
    score,
    strengths,
    gaps,
    suggestions,
    deeperQuestions: deeperQuestions.slice(0, 5),
    generatedAt: Date.now(),
    completedAt: null,
  };

  // Save to session
  if (session) {
    session.review = review;
    session.updatedAt = Date.now();
    saveAll(all);
  }

  return review;
}

// Generate mentor questions from key concepts
export function generateMentorQuestions(keyConcepts: string[]): string[] {
  const questions: string[] = [];

  if (keyConcepts.length > 0) {
    questions.push(`In your own words, explain "${keyConcepts[0]}".`);
  }
  if (keyConcepts.length > 1) {
    questions.push(`How does "${keyConcepts[1]}" relate to "${keyConcepts[0]}"?`);
  }
  if (keyConcepts.length > 2) {
    questions.push(`What's a real-world example of "${keyConcepts[2]}"?`);
  }

  // Generic fallbacks
  questions.push("What was the most important takeaway from this lesson?");
  questions.push("If you had to teach this to a friend, where would you start?");

  return questions.slice(0, 5);
}

// Tag management
export function addTag(nodeId: string, tag: string): void {
  const all = loadAll();
  const session = all[nodeId];
  if (!session) return;
  if (!session.tags) session.tags = [];
  const normalized = tag.trim().toLowerCase();
  if (!normalized || session.tags.includes(normalized)) return;
  session.tags.push(normalized);
  session.updatedAt = Date.now();
  saveAll(all);
}

export function removeTag(nodeId: string, tag: string): void {
  const all = loadAll();
  const session = all[nodeId];
  if (!session || !session.tags) return;
  session.tags = session.tags.filter(t => t !== tag);
  session.updatedAt = Date.now();
  saveAll(all);
}

export function getAllTags(): string[] {
  const all = loadAll();
  const tagSet = new Set<string>();
  for (const session of Object.values(all)) {
    if (session.tags) {
      for (const tag of session.tags) {
        tagSet.add(tag);
      }
    }
  }
  return Array.from(tagSet).sort();
}

// Evaluate mentor answer quality
export function evaluateMentorAnswer(answer: string): { feedback: string; quality: "too-short" | "good-start" | "solid" | "excellent" } {
  const words = answer.trim().split(/\s+/).filter(Boolean).length;
  if (words <= 5) return { feedback: "Try expanding your answer a bit more...", quality: "too-short" };
  if (words < 20) return { feedback: "Good start! Can you add more detail?", quality: "good-start" };
  if (words < 50) return { feedback: "Solid answer! You're demonstrating understanding.", quality: "solid" };
  return { feedback: "Excellent! Thorough and well-explained.", quality: "excellent" };
}
