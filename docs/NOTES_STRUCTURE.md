# ARCHIVE — notes structure backlog

> **Do not implement from this file.** Flatten-notes is in ROADMAP Later
> (only if someone actually uses notes). Current product: `docs/ROADMAP.md`.

# Notes & Structure — backend initiative + UI plan

> A living backlog for the note-taking *structure* (backend/data) pass and the
> UI-improvement plan. Same spirit as docs/PLAN.md: each item has problem →
> approach → acceptance. North star (unchanged): **simplicity is the product** —
> calm, paper-first, no gamification, offline/anonymous-safe, RLS via the
> session client. Work one item at a time behind a green `npm run doctor`.

## Current structure (as-is)
- `notebooks → notes → note_blocks`, all owner-only RLS. `notes.parent_note_id`
  gives subnotes; `notes.lesson_id` links a note to a lesson (set only by the
  WI-2 "what tripped you up?" reflection — `createNote` never sets it).
- `note_blocks`: `type` (text/heading/checklist/image/divider) + `content` jsonb
  + `upload_id` (private image) + `sort_order`. Pure model in `blocks.ts`
  (tested); read layer `queries.ts`; writes `actions.ts`; UI `NotesWorkspace`
  (flat list) + `NoteScreen`/`BlockEditor` (calm editor, WI-5) + `ReviewPanel`.
- `/notes` is one flat newest-first list; notebooks exist in the schema but are
  hidden from the default view (RETOUCH).

## Shipped
- **NS-1 — real list previews + lesson labels.** `listNotes` now builds a calm
  one-line preview from each note's first blocks (one grouped read, no image
  signed URLs) via the pure, tested `notePreviewFromRows`, and surfaces
  `lesson_id` as a "From <lesson>" label on the workspace list. `NoteSummary`
  gained `lessonId`/`lessonTitle`; demo shape kept in sync. (Was: title-only,
  `preview: null`.)
- **NS-3 — relative timestamps.** Pure, locale-free `formatRelativeTime` (+ test)
  shows "2h ago / yesterday / 3w ago" on each note row, computed post-mount to
  avoid a hydration mismatch.
- **NS-4 — honest note timestamps on body edits.** DB trigger (migration 0007)
  bumps `notes.updated_at` whenever a note's blocks change
  (insert/update/delete), so a body-only edit correctly reorders the list and
  refreshes "edited X ago" — previously only title edits did. DB-enforced; no
  app changes. (Surfaced by NS-3.)
- **NS-2 — notes search.** A calm search box on `/notes` filters the list
  instantly by title + preview + lesson label (pure, tested `noteMatchesQuery` /
  `filterNotes`) with a quiet "no matches" state. Client-side (right for this
  scale); full-body server search left as NS-2b.
- **NS-4b — lesson → full note.** Once a lesson reflection is saved, MissedNote
  shows a calm "Open as a full note →" link to `/notes/<id>`, so a quick "what
  tripped you up?" can grow into a real multi-block note. With NS-1's
  "From <lesson>" labels this closes the lesson↔notes loop.

## Backend backlog (do next, in order)
- **NS-2b — full-body server search (NS-2 client filter already shipped).** When
  the note count grows, add server search. Approach:
  owner-only `searchNotes(q)` in `queries.ts` — `ilike` on `notes.title` and on
  `note_blocks.content->>'text'`, dedupe to note ids, return `NoteSummary[]`
  (reuse the preview/lesson plumbing). UI: a calm search input on `/notes`
  (server action or client filter over the loaded list for small sets; prefer a
  server query so it scales). Acceptance: typing matches title OR body text;
  empty query = full list; offline/anonymous = no-op empty.
- **NS-3 (SHIPPED) — relative timestamps.** Problem: the list shows no "when". Approach: a
  pure `formatRelativeTime(iso, now)` util (+ test) → "edited 2h ago"; show on
  the list + note header from `updatedAt`. Acceptance: stable, locale-light,
  pure-tested; nothing shown when `updatedAt` is null (offline demo).
- **NS-4b (SHIPPED) — lesson ↔ notes loop.** MissedNote now links to the full note. Partly covered already by
  NS-1's "From <lesson>" labels + the lesson's WorkArea reflection. Problem: a lesson links to its note (one way)
  but the lesson page never shows it. Approach: `getNotesForLesson(lessonId)`
  (owner-only) + a quiet "Your notes for this lesson" link on
  `/learn/[lessonSlug]` (below the player, near WorkArea). Acceptance: a learner
  who wrote a reflection sees a link back to it; absent/anonymous = nothing.
- **NS-5 — notebooks decision (needs owner).** Either (a) bring back a light
  "filed under <notebook>" chip + filter (schema already supports it), or (b)
  formally retire notebooks (keep the table, prune `createNotebook`/`listNotebooks`
  dead paths). Don't act without a call — it's a product/UX choice.
- **NS-6 — note metadata (small).** Optional block-count / "3 checklist items"
  summary on the list; pure helper + test. Low priority.

## UI-fix plan (the "how to fix / improve UI" pass — most needs owner eyes)
- **Notes UI:** NS-1 preview + lesson chip shipped. Next: NS-3 relative time,
  NS-2 search box, and (decision) section "lesson reflections" vs "free notes".
- **Editor (BlockEditor):** already calm (WI-5). Polish: focus order + aria on
  the quiet "+"/move/delete controls; touch targets; mobile width.
- **App-wide responsive + a11y pass (Batch C leftover):** the deep-work player,
  dashboard, plan, and notes need a mobile-width + a11y sweep (focus rings,
  aria-current, contrast, keyboard). **Do this with the owner watching / against
  screenshots** — it's visual and easy to regress headlessly.
- **Design tokens:** keep using `--ink/--muted/--accent/--hairline/--surface`;
  no raw hex; mono microlabels. Audit any drift introduced by new surfaces.

## Other open initiatives (so "keep working" always has a queue)
- **Next 15→16 migration — STAGED on branch `chore/next-16`, now FULLY on Next 16 + eslint-config-next 16 (native flat config), green (doctor: eslint . 0 errors / 9 warns + 242 tests + build; e2e 5/5). The ONLY remaining gate before ff-merge is a SIGNED-IN preview smoke (middleware now builds as "Proxy"; server actions + signed-in SSR aren't covered by the env-emptied e2e) — deploy the branch preview, sign in, walk a lesson + a note. Lint was migrated off the (v16-incompatible) FlatCompat to eslint.config.mjs importing eslint-config-next/core-web-vitals + /typescript; v16's newer react-hooks rules (set-state-in-effect, refs) are set to "warn" on intentional mounted/timer/ref patterns. Detail below (lint + eslint-config-next sub-steps now done):**
  `npm install next@16` + `next build` succeeds (all 15 routes; Next only auto-edits
  tsconfig: `jsx: react-jsx` + a `.next/dev/types` include). Remaining work before it
  can ship: (1) `next lint` is REMOVED in 16 — migrate the `lint` script to the ESLint
  CLI (flat `eslint.config.mjs` via @eslint/eslintrc FlatCompat extending
  next/core-web-vitals + next/typescript) and bump eslint-config-next→16; (2) commit
  the tsconfig auto-changes; (3) verify the SIGNED-IN runtime (middleware is now
  "Proxy", server actions, SSR data) — the env-emptied e2e doesn't cover it, so do a
  signed-in smoke on the `next` preview before ff-merging to main. Reverted for now to
  keep prod stable. NOT a blind bump: it's a framework major with an unverifiable
  signed-in surface.
- **Batch C leftovers (player):** (1) dead-state trim — `simpleMode` is a
  hardcoded `true` and `sessionStarted` is `useState(true)` never unset, leaving
  unreachable branches in `useLessonMachine`/`SessionHeader`/`PureSTEMLesson`;
  remove one at a time behind green doctor + e2e. (2) simplicity cuts — the
  step-1 "restate in one sentence" gate (e2e asserts the reveal→restate
  placeholder), the per-step "Slow down —" intervention banners, adaptive dwell
  (5/8/12s); each changes tested behavior → update the e2e in the same change.
  (3) mobile + a11y player pass (with the owner).
- **Cosmetics:** `signInAction`/auth-callback JSDoc say "/onboarding or /learn"
  but route to `/dashboard`; `dwell.ts` stale key `learnv2_e2e_fastdwell`
  (rename with the e2e together); prune any remaining dead notebook exports.
- **Pre-launch ops:** enable Supabase "Leaked password protection"; rotate the
  service-role key + DB password pasted in chat; triage Dependabot PRs; the 2
  moderate npm advisories are dev-only (jsdom/testing-library transitive).

## Done-this-pass log
- NS-1 (notes list previews + lesson labels) — shipped + live.
- NS-3 (relative timestamps on the notes list) — shipped + live.
- NS-4 (DB trigger: notes.updated_at bumps on block edits, migration 0007) — shipped + live.
- NS-2 (client-side notes search box) — shipped + live.
- NS-4b (lesson reflection → "open as a full note" link) — shipped + live.
- E-1 (lessonGates progression-gating unit tests) — shipped.
- E-2 (SessionSummary debrief RTL tests) — shipped.
- Advisor hardening (migration 0008): pinned touch_note fn search_path + wrapped per-user RLS auth.uid() in (select ...) — cleared the search-path security warning + all 52 auth_rls_initplan perf warnings; applied to live + re-verified.
- Coverage: repsFlow (Reps CTA), dwell (+ SSR branch), calibration (quadrants/verdict edges) unit tests — shipped; full suite green.
- Coverage: useMistakeTracker hook (renderHook) — shipped (235 tests total).
- Deps (E-4 safe set): @supabase/ssr 0.7→0.12 + lucide-react 1.22 + tailwind 4.3.2 — verified + shipped. vitest 4 assessed (needs a rolldown-vite JSX config migration) + reverted; next 16 / ts 6 / eslint 10 held for dedicated passes.
- Coverage: useStopwatch hook (fake timers: count-up / pause / resume / reset / autoStart / interval cleanup) — shipped (242 tests total).
- Next 15→16: assessed — builds clean (only auto-edits tsconfig); staged for a dedicated pass (lint→ESLint-CLI + signed-in runtime smoke). Reverted to keep prod stable. See "Other open initiatives".
- Lint: migrated `next lint` → ESLint CLI (`eslint .`) — forward-compatible (verified green on 15.5), unblocks Next 16; shipped to main.
- Next 15→16: STAGED on branch chore/next-16 — green (doctor + e2e 5/5; next 16.2.9; eslint-config-next kept 15.5.19). Awaiting a signed-in preview smoke + eslint-config-next-16 native-flat follow-up before ff-merge.
- Next 16 lint: migrated eslint.config.mjs to eslint-config-next 16 NATIVE flat config (dropped FlatCompat) on chore/next-16 — branch now fully Next 16 + eslint-config-next 16, green (doctor + e2e). Only the signed-in smoke remains before merge.

## Batch E — coverage + hygiene (proposed; safe + autonomous)
The dead-state trims (sessionStarted + simpleMode) are done. The remaining
flagged Batch C "simplicity cuts" — the step-1 "restate in one sentence" gate,
the per-step "Slow down" intervention banners, adaptive dwell (5/8/12s) — are
BEHAVIOR + e2e changes and pedagogy calls, so they need the owner's yes/no, not a
unilateral cut. Mobile/a11y, NS-5 notebooks, and the pre-launch ops also need the
owner. The next low-risk autonomous lane is coverage + backend hygiene:
- **E-1** — unit-test the still-untested pure player logic: lessonGates
  (canAdvanceTo / getStepDisabledReason), repsFlow (repsActionState), dwell
  (dwellMs), calibration (confidenceFeedback). Purely additive.
- **E-2** — a small RTL pass on a presentational component or two (e.g.
  SessionSummary states); jsdom + Testing Library are already wired.
- **E-3 (DONE via the advisor review)** — the FK indexes already exist (the advisor flagged them only as *unused* at this data size), and the real perf finding (auth_rls_initplan) is fixed in migration 0008. No new indexes needed now. Original note: review hot queries for missing indexes:
  review_items (user_id, due_at), lesson_attempts (user_id, created_at), notes
  (user_id, updated_at). Add via a migration; verify with db:verify + EXPLAIN.
- **E-4 (DONE — safe set)** — bumped @supabase/ssr 0.7→0.12 + lucide-react 1.22 +
  tailwind 4.3.2 (verified + shipped; prod /dashboard=307 confirms the auth
  middleware works on 0.12). HELD for dedicated passes: next 15→16, typescript 6,
  eslint 10 / eslint-config-next 16 (framework/toolchain majors); vitest 3→4 (v4's
  rolldown-vite ignores `esbuild.jsx: automatic`, so the .tsx tests fail to parse —
  needs @vitejs/plugin-react or a rolldown JSX config). @types/node stays on 20.x
  (matches the Node-20 runtime).
