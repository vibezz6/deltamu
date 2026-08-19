# ARCHIVE — pre-v3 design brief

> **Do not implement from this file.** It describes the deleted 7-step wizard
> (dwell timers, jot-to-finish, six-stage ribbon). Current product + plan:
> `docs/ROADMAP.md` and `AGENTS.md`. Kept only so old session links still resolve.

# Simplework — Self-Contained Engineering Brief

> **READ THIS FIRST — about you, the assistant receiving this brief.**
> You are a reasoning model with **no access to files, tools, a terminal, or the
> repository**. You cannot open paths or run code. **Everything you need is inline
> in this document** — the relevant source excerpts, the data model, the design
> tokens, and the product intent are all pasted below.
>
> **Your job:** propose designs and write complete, drop-in code from this brief.
> Because you can't see the repo, when you write code, output **whole functions /
> whole components** (not diffs against unseen code) and **state your assumptions**
> explicitly. A human (or a tool-using agent) with the repo will apply your output.
>
> Stack: **Next.js 15.5 (App Router) + React 19 + TypeScript + Tailwind v4 +
> Supabase (`@supabase/ssr`: auth + Postgres + Storage)**, deployed on Vercel.

---

## 0. North Star (every decision defers to this)

**Simplicity is the product.** Direct quote from the product owner: *"simplicity is
key and we need to give that vibe."* If a change adds steps, controls, copy, or
cognitive load, it is probably wrong. Prefer removing over adding. Impressive-but-
busier = regression.

Existing principles to preserve:
- **Paper-first** — the learner works problems on real paper, then self-reports.
  There is no forced think timer; the desk never locks Check behind a dwell.
- **No gamification** — no points, badges, or streak-currency (it's deliberately
  hardcoded off).
- **Calm UI** — muted palette, mono microlabels, generous spacing, one task on
  screen at a time.
- **Offline/anonymous-safe** — every data path no-ops gracefully when Supabase is
  unconfigured or the user is signed out (bundled demo content renders, nothing
  throws). Don't break this.

---

## 1. What Simplework is
A **paper-first deep-work study workspace for STEM (math first)**. A learner opens
a lesson and works one idea to mastery through a 7-step loop, self-reporting their
paper work; the app then schedules spaced review of whatever they missed.

The 7 steps (labels, in order): **Learn → Check → Guided → You-try → Reps →
Prove it → Lock in.**

---

## 2. Data model (Postgres, all tables have Row-Level Security; owner-only)
You can't see the migrations, so here is what matters:

- `subjects, topics, lessons, problems` — seeded curriculum content
  (currently 1 subject, 6 topics, 13 lessons, 39 problems).
- `profiles` — one per user (`onboarding_completed_at` gates onboarding).
- `user_progress` — one row per (user, lesson): `status, score,
  time_spent_seconds, started_at, completed_at`.
- `lesson_attempts` — one row per answered "Prove-It" problem: `is_correct,
  selected (jsonb: {index, confidence}), attempt_no, mistake_type`.
- `review_items` — the spaced-repetition queue: `user_id, problem_id, due_at,
  interval_days, streak, last_reviewed_at`.
- `placement_sessions, placement_responses` — calibration/placement.
- `plans, plan_items` — the skill-map plan.
- `notebooks, notes, note_blocks` — the notes system.
- `uploads` — metadata for photos of paper work (files live in a private
  `work-uploads` Storage bucket; RLS = `auth.uid() = user_id`).
- `activity_days` — per-day activity for the quiet "you showed up" signal.

**Invariant:** all writes use the user's **session** Supabase client (anon key +
auth cookies), so RLS enforces owner-only. The service-role key is **server-only**
and must never reach the browser.

---

## 3. The deep-work loop — how it works + the code that matters

The whole in-session state lives in one React hook, `useLessonMachine`. In-session
state is **ephemeral** (no local persistence); on finish it emits a
`LessonCompletion` object that a server function writes to Supabase.

### 3.1 How attempts are recorded
```ts
// recordAttempt bumps the counters and (on a miss) logs the mistake.
const recordAttempt = useCallback((wasCorrect: boolean, mistakeNote?: string) => {
  setAttempts((a) => a + 1);
  if (wasCorrect) setCorrect((c) => c + 1);
  setRecentAnswers((prev) => [...prev, wasCorrect].slice(-3));
  if (mistakeNote) {
    setMistakes((prev) => prev.includes(mistakeNote) ? prev : [...prev, mistakeNote].slice(0, 4));
    mistakeTracker.recordMistake({ /* sectionId, type, context, … */ });
  }
}, [currentStep, mistakeTracker]);
```

### 3.2 The self-report handlers (THIS IS WHERE BUG #1 LIVES)
Two handlers are **correctly guarded** (they lock after the first interaction):
```ts
const handleQuickCheck = (opt: number) => {
  if (qcSelected !== null) return;          // ✅ locks
  if (!qcConfidence) return;
  /* … records exactly once, pushes the miss to missedItems once … */
};

const checkQuizQuestion = (qi: number) => {
  if (quizRevealed[qi] || quizSingle[qi] === undefined) return;  // ✅ locks
  /* … records once … */
};
```
Three handlers are **NOT guarded** — every click re-fires `recordAttempt` and
re-pushes duplicates into `missedItems` / `calibration`:
```ts
// Guided "missed / matched" — no lock:
const markGuided = (i: number, ok: boolean) => {
  timer.start();
  setGuidedReveals((prev) => ({
    ...prev,
    [i]: { ...(prev[i] || { attempted:false, hint:false, solution:false }), attempted:true },
  }));
  recordAttempt(ok, !ok ? `Guided: ${lesson.workedExamples[i]?.problem.slice(0,40)}` : undefined);
};

// You-try self-report — no lock, and pushes a dup miss each click:
const handleTrySelfReport = (i: number, ok: boolean) => {
  setTrySelfReported((prev) => ({ ...prev, [i]: { correct: ok } }));
  recordAttempt(ok, !ok ? `Try: ${practicePrompt(lesson.tryIt[i]).slice(0,50)}` : undefined);
  if (!ok && lesson.tryIt[i]) setMissedItems((prev) => [...prev, lesson.tryIt[i]]);  // ⚠ dup on re-click
  setCalibration((c) => [...c, { confidence: tryConfidence[i] ?? "think", correct: ok }]);
};

// Reps/practice self-report — no lock:
const checkPractice = (ok: boolean) => {
  setPracticeChecked((prev) => ({ ...prev, [practiceIdx]: { correct: ok, solutionShown: true } }));
  recordAttempt(ok, !ok ? practicePrompt(lesson.practice[practiceIdx]).slice(0,50) : undefined);
};
```
"Reps" re-drills this session's misses first:
`repsSource = [...missedItems, ...lesson.practice.slice(0,2)]`.

### 3.3 Spaced repetition (pure, already implemented)
```ts
export const INTERVAL_DAYS = [1, 3, 7, 16] as const; // expanding ladder, days
export const MASTERY_STREAK = 4; // 4 correct spaced recalls → mastered, leaves queue

export function nextSchedule(priorStreak: number, correct: boolean, now = Date.now()) {
  const streak = correct ? priorStreak + 1 : 0;            // miss → reset to 0 (due tomorrow)
  const intervalDays = INTERVAL_DAYS[Math.min(Math.max(streak,0), INTERVAL_DAYS.length-1)];
  return { streak, intervalDays, dueAt: now + intervalDays*86_400_000, mastered: streak >= MASTERY_STREAK };
}
```

### 3.4 What gets persisted on finish (server-only, owner-only)
On completion the server: upserts `user_progress`; inserts one `lesson_attempts`
row per answered Prove-It; and for **each missed Prove-It problem**, upserts a
`review_items` row scheduled via `nextSchedule(priorStreak, false)`. It maps
Prove-It answers to seeded `problems` by order. It is a **safe no-op** when
unconfigured or signed out.

**Gap:** the only signal currently feeding the schedule is "missed at Prove-It."
There is **no "I understand it now" verdict** after Reps, and the review surface
(below) is passive.

---

## 4. The work items (prioritized). P0=correctness, P1=core, P2=polish, P3=spike.
Each: **problem (owner's words) → cause → spec → acceptance.**

### WI-1 (P0) — Self-report must lock to one choice
**Owner:** *"clicking missed or matched it doesn't lock to 1 and you can click
missed unlimited times and it messes up [data]."*
**Cause:** see §3.2 — `markGuided`, `handleTrySelfReport`, `checkPractice` have no
idempotency guard (unlike `handleQuickCheck`/`checkQuizQuestion`).
**Spec:**
- Add a per-item verdict store and lock after the first report, mirroring the
  guarded handlers: guided → `if (guidedResult[i] !== undefined) return;`
  you-try → `if (trySelfReported[i] !== undefined) return;`
  reps → `if (practiceChecked[practiceIdx] !== undefined) return;`
- **Dedupe** `missedItems` (key by problem id / prompt) so a miss can't be queued
  twice.
- Render the locked state (disabled control showing the chosen verdict); the only
  forward action is "continue."
- Default: a verdict is **not** changeable (simplest; matches quiz). If you choose
  to allow changing it, you must *reconcile* counters (decrement old, apply new),
  never append.
**Acceptance:** N clicks on a self-report → exactly **one** recorded attempt and at
most **one** `missedItems` entry; accuracy and the resulting review schedule are
independent of click count.

### WI-2 (P1) — Replace the "Private / upload photo" block with a missed-work note
**Owner:** on a guided item, scrolling shows a **"Private"** badge + an **"upload
photo"** card. *"That's not what we want — we want notes for the problems you marked
missed (didn't match), plus an option to submit your work. It's so security-focused
it's suspicious — curate it."*
**Cause:** the "show your work" component is privacy-maximalist. Its actual copy:
```
[Lock icon] PRIVATE
Show your work
Snap a photo of the paper you worked on — only you can see it. Optional, and no pressure.
[Save privately]   →  "Saved privately — only you can see it."
[ShieldCheck] Private by default · JPG, PNG, WebP or HEIC · up to <max>
```
The repeated "Private / privately / Private by default / only you can see it" reads
as suspicious and buries the real intent.
**Spec (reframe around the miss; demote the photo; one calm privacy line):**
- **Primary:** a light **"What tripped you up?"** note attached to the *missed*
  items (the ones self-reported wrong). One calm textarea per missed concept. Make
  this the headline.
- **Secondary:** an optional **"Attach your work"** button (the existing photo
  upload) — a single quiet button, **not** a card with its own privacy manifesto.
- **Security copy:** reduce to ONE subtle line (e.g. "Only you can see your notes
  and uploads."). Remove the Lock eyebrow, the ShieldCheck banner, "Save privately,"
  "Private by default." Keep the real RLS + private-bucket behavior; only the
  *messaging* changes.
- Persist the missed-note when live (reuse the notes tables or a per-attempt note —
  smallest change wins). Preserve the offline preview.
**Acceptance:** a learner who missed item(s) sees one calm "what tripped you up"
prompt + an optional quiet "attach your work"; ≤1 short privacy line; no "Private"
eyebrow / shield banner.

### WI-3 (P1) — Make review real ("Understood" loop + a drill that does something)
**Owner:** *"Add an 'Understood' button inside reps so we can see what to work on
next — make up a system. We have a review button but nothing happens when you click
it."*
**Cause:** SRS infra exists (§3.3–3.4) and misses are scheduled, but (a) no learner
verdict feeds it after Reps, and (b) the review screen is a **passive snapshot**
("never a quiz") so clicking it does nothing actionable.
**Spec (build on the existing ladder):**
- **Understood control:** after each Reps item (and at Lock-in per missed concept),
  show **"Understood ✓ / Still shaky."** Map to `correct` true/false and feed into
  the completion payload so the server schedules via `nextSchedule(priorStreak,
  understood)`: Understood → streak++ (push interval out, 4-in-a-row masters it);
  Still shaky → streak 0, due tomorrow. (Extend the completion object to carry a
  per-concept verdict, not just Prove-It correctness.)
- **Active review drill** (a real `/review`): load `review_items` where
  `due_at <= now()` (owner-only), show each linked problem, learner self-reports
  Understood/Still-shaky → `nextSchedule` → update the row. Empty state: "Nothing
  due — you're caught up."
- **"What to work on next":** derive from due `review_items` + the dominant
  `mistake_type` in `lesson_attempts`; show ONE calm line on the home screen and at
  Lock-in (e.g. "Next: revisit *Absolute Value* — sign slips"). No nagging.
**Acceptance:** clicking review opens a real due-items drill; a verdict reschedules
per the ladder; a truthful "work on next" line appears; mastered items leave the
queue.

### WI-4 (P1) — Unify lesson UI with the rest of the app
**Owner:** *"UI in lessons doesn't match the UI in home — almost there, needs
locking in."*
**Cause:** the lesson player uses ~583 lines of bespoke CSS while the rest of the
app uses shared UI primitives + design tokens (below). Different type scale/spacing
/card treatment → the "off" feeling.
**Spec:** treat the **home/dashboard** as the reference. Re-skin the player's
chrome (headers, cards, microlabels, buttons, spacing, radii, focus rings) onto the
shared tokens/components; cut the bespoke CSS down to only genuinely player-specific
layout. Keep one idea per screen.
**Design tokens to use everywhere (CSS variables):** `--ink` (primary text),
`--muted` (secondary), `--accent` / `--accent-fg` / `--accent-hover`, `--hairline`
(borders), `--surface`, `--bg`, `--radius`, `--radius-lg`, `--focus-ring`.
**Canonical microlabel:** `font-mono text-[11px] uppercase tracking-[0.2em]
text-[var(--muted)]`. **Cards** support `variant` (accent/quiet) + `density`
(normal/roomy) + `interactive`. No raw hex — tokens only.
**Acceptance:** lesson and home share type scale, card style, accent usage, and
microlabels in both light and dark.

### WI-5 (P2) — Calm the notes editor
**Owner:** *"Notes UI seems very overwhelming — needs tests/previews, just don't
like it."*
**Cause:** the block editor is large (~800 lines) with 5 block types
(`text, heading, checklist, image, divider`), an always-visible add menu, and
per-block move/delete chrome shown at all times.
**Spec (subtract):** new note defaults to a single **plain-text** surface; reveal
block types only via a quiet "+" (progressive disclosure); hover/focus-reveal the
move/delete controls instead of always showing them; add a clean **read/preview**
mode; reconsider whether image/divider are needed for v1. Keep autosave + private
signed-URL images working.
**Acceptance:** a fresh note looks like a clean page + cursor; advanced controls
appear only on intent; a preview mode exists.

### WI-6 (P3, SPIKE) — A good-looking on-screen "write on paper" surface
**Owner:** *"We need to write on paper — not too much, but in a good-looking way if
possible. Big maybe — we should test it."*
**Context:** the app is already paper-*first* (pushes real paper + dwell). This asks
for a tasteful in-app writing/scratch surface.
**Spec (timeboxed; pick ONE):** (a) a styled "paper" note area (ruled/grid bg, nice
type) for the Lock-in reflection, or (b) a light stylus/touch canvas for working a
step. **Kill criteria:** if it adds friction, hurts performance, or competes with
real paper, **drop it.** Don't ship anything that makes a screen busier. Deliver a
written ship/iterate/drop recommendation first.

### WI-7 (P1, cross-cutting) — Reduce the complexity surface
The loop carries a lot of machinery (adaptive dwell timing, "struggle
interventions," generated coaching tips, a `learnv3` 5-movement experiment flag,
multiple confidence-calibration paths). Per the north star, audit each for
learner-visible value; hide behind defaults or remove; resolve the experiment flag
(ship one model or delete the branch); trim coaching copy to short plain lines.
**Acceptance:** fewer controls/copy per step; flags resolved; behavior still
covered by tests.

---

## 5. Suggested sequence
1. **WI-1** (tiny, unblocks trustworthy stats + SRS).
2. **WI-3 + WI-2** together (they share the "missed item" surface).
3. **WI-4** (build new surfaces in the unified language).
4. **WI-5**, then **WI-7** as ongoing hygiene. **WI-6** last.

## 6. Guardrails (don't break)
- RLS everywhere; session client for writes; service-role key server-only.
- Offline/anonymous must render demo content and never throw.
- No gamification; simplicity wins ties.
- Auth redirect origin resolution prefers an explicit site-URL env var, else the
  request host; the canonical production host is slug-independent — keep the
  Supabase Auth "Redirect URLs" pointed at it.
- (Deploy note for the tool-using agent who applies your work: the project must be
  built as a Next.js app on Vercel; production is the `main` branch and is public,
  preview branches are auth-gated.)

## 7. How to respond to this brief
Because you have no repo access: when asked to implement an item, output the
**complete** function/component/SQL, name the file it should go in (best guess),
and **list your assumptions**. Prefer the smallest change that satisfies the
acceptance criteria. When in doubt, choose the simpler, calmer option.
