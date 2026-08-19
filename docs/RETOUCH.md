# ARCHIVE — 2026-06-28 retouch notes

> **Do not implement from this file.** Nav, review, and notes have moved on.
> Current product + plan: `docs/ROADMAP.md` and `AGENTS.md`.

# Simplework — Retouch / Debug Notes (2026-06-28)

A whole-app debug pass + a decisive simplification of note-taking and note-reviewing.
Reviewed: deep-work player (`stem/`), notes (`notes/`), review (`/review`, `/notes/review`),
dashboard, uploads, auth/middleware. Build + 143 vitest + 5 e2e + Supabase security
advisors were all green at the end of this pass.

## The big structural change — notes & review are now simpler
The product owner's #1 ask: note-taking and note-reviewing were too complicated.

**Before:** review was split across THREE surfaces — `/review` (active SRS drill),
`/notes/review` (a whole page wrapping a passive snapshot), and the same snapshot
embedded again on `/notes`. Notes were grouped under a notebooks→notes hierarchy
with a "New notebook" button.

**After (this pass):**
- **One review home: `/review`.** It resurfaces recent notes + recent slips *and*
  runs the due-items drill. `/notes/review` is now a thin redirect to `/review`
  (old links/bookmarks still work). The duplicated embedded panel on `/notes` is gone.
- **`/review` now has a top-nav entry** (Lessons · Plan · Notes · Review) — previously
  the active drill had no front door.
- **`/notes` is a single flat "Your notes" list** (newest first). The notebook
  grouping + "New notebook" button are removed from the default view (the schema is
  untouched; subnotes still reachable inside a note).
- **Note editing stays calm** (kept WI-5): opens as plain text, block types behind a
  quiet `+`, per-block controls reveal on hover/focus, plus a read/preview mode.
- No DB schema changes. Autosave, the temp→real id remap, signed-URL images, RLS, and
  offline/anonymous safety all preserved.

## Fixed this pass (debug findings → fixes)
- **Dead `learnv3` settings toggle removed.** After WI-7 deleted the flag, a Settings
  control remained that wrote a `localStorage` key nothing reads — a control that did
  nothing. Removed the component, its import, and the "Lessons" settings section.
- **Finish-step bug (WI-3 correctness).** `canFinish` was `allQuizDone && hasJot`; the
  Prove-It wrong-answer textarea appends to the lock-in jot, so a finish CTA could
  appear at Prove-It (step 5) and **skip Lock-in (step 6)** — where the "Understood /
  Still shaky" verdicts are set (misses then wrongly defaulted to still-shaky). Now
  `canFinish` also requires `currentStep === 6`; Prove-It only ever shows "Continue to
  Lock it in."
- **Gamification removed (hard guardrail).** Dropped the "⚡ Fast track available /
  Skip ahead" block in the debrief and the reflection word-count quality ladder
  ("Good start → Solid reflection → ✓ Deep reflection"), plus the dead "Day N" streak
  display. No points/badges/streak/skip-ahead framing remains in the touched files.
- **Duplicate work-upload surface removed.** The lesson page rendered both a debrief
  `WorkUploader` *and* the WI-2 `WorkArea` below. Removed the debrief uploader; the
  calm WI-2 "What tripped you up?" + quiet attach is the single work surface.
- **Flaky crown-jewel e2e hardened.** `simple-step-ribbon`'s "reveal → restate" did an
  early click that could land before React hydrates (silent no-op) under parallel
  load. Wrapped it in a `toPass` re-click (matching the self-report spec). CI runs
  `workers=1` so CI was never affected; this fixes local parallel runs.
- **Stale copy:** dashboard "Notes" quick-link no longer says "notebooks, subnotes,
  review snapshots."

## Later work (updated 2026-07-10)

- **DONE — ribbon 6 stages + dead-state trim + restate cut + slow-down removed + fixed dwell.**
- **DONE — PR1+PR2 trust/integrity (pause honesty, abandon path, QC labels, repsSource, jot copy, integers practice).**
- **DONE — full-session e2e (`e2e/full-session.spec.ts`) + pause honesty assertion.**
- **DEFERRED — mobile/a11y player** (owner desktop-only; skip unless requested).
- **LOW — unused notebook exports** (`createNotebook`, `listNotebooks` unused from UI; `demoNotebook` still used by offline demo). Prune when convenient.
- **LOW — `docs/PLAN.md` is a design archive** (still says 7-step / older catalog); trust AGENTS.md + code.
- **Ops:** Supabase "leaked password protection"; rotate secrets before public launch.
- **Content later:** Multi-step Word Problems; Error Analysis & Pitfalls Review.


## Guardrails held throughout
RLS via the session client; service-role key server-only; every data path offline/
anonymous-safe (no throws when Supabase is unset/signed-out); no schema changes;
no gamification; calm, short copy; nothing made busier.
