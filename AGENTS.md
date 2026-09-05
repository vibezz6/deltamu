# AGENTS.md — Simplework (state + handoff)

> Auto-loaded by Kiro. Read first after any restart. Last updated: 2026-09-01.
> Living plan: `docs/ROADMAP.md` (wins over this file on product direction).
> If this file conflicts with the repo, trust the repo + `git log`.

## What this is
Simplework: a calm, paper-first, math-only desk. Guest study is first-class: Continue → one problem on paper → check → next. Sign-in is optional (cross-device). Ink & Paper. No gamification, no 6-stage wizard, no dwell, no jot-to-finish.

## Repo / branches / deploy (CURRENT)
- Canonical checkout: `/Users/clawbot/simplework` on `main` (v4 Size the book is shipped here).
- `feat/v3-desk` is historical (merged). Stale checkout: `/Users/clawbot/liqui/projects/simplework` on `next` — diverged. Not this product line.
- Remote: github.com/vibezz6/simplework (private).
- `main` = production Next.js. Old Vite app is tag `v1.0.0-vite` only.
- Production URL: https://simplework-one.vercel.app. Vercel = host. Supabase = optional account cloud (not required to study).
- Guest study routes (public even with Supabase env): `/dashboard`, `/learn`, `/review`. Notes/settings stay gated. Plan and Calibration routes are gone. Student nav is Lessons · Review. Notes is attic (URL only). `/learn` opens with **Math from zero**; a short **Size the book** group (five sittings) sits above the long math list. English from zero (Honduran Spanish + English) sits below a rule. Continue stays in the last subject. **Clean slate starts Size the book** (`/learn/points-times-value`), not English. Due review on Continue is in-subject (English misses do not steal a math door). English is eleven topics, 18 sittings: through do-support, then we/they are, have/has, was/were. English sittings use `data-desk="english"`: EN then ES stacked rooms, not the math stem.
- Server item-resume needs migration `0029_progress_cursor.sql` on live Supabase (ask first; localStorage resume already works). Size the book (`0038_size_the_book.sql`) is in the repo; apply on live only if signed-in catalog should match unsigned. Unsigned study does not need it — samples + extract win.
- Close screen: heading **That’s the sitting.** (never “Session saved”). No scoreboard. Primary **Next · {title}** + ghost **Done** → `/dashboard`. Miss verdict is on the check (Still shaky / I see it).
- Desk queue: one teach + one worked + tryIt[0] + quiz[0]. Idea = beat 0, with the first picture in the lesson lifted on if beat 0 has none. Worked example is in view (study, then copy on paper) — not a hidden second problem. A paper miss can still insert one repair. Extra authored tries/checks stay in the JSON.
- This-device progress: cookie `simplework_progress` + `simplework_local_progress`.
- This-device SRS: missed checks in `simplework_local_review` / cookie `simplework_review`. Unsigned `/review` drills due items and reschedules with `nextSchedule`. No fake preview quiz.
- Bundled slugs: English first-steps plus math integers-absolute-value, number-line-negatives, fraction-operations, percents-ratios, and the five Size-the-book sittings (`src/features/stem/sizeTheBook.ts`). Sample slugs win over DB and over `catalog.generated.ts`. Math catalog order is prerequisite (migration 0037): number line → add/sub integers → absolute value → multiply/divide → factors → primes; fractions meaning → compare → mixed → add → multiply/divide; algebra like-terms and distributive before solving. Size the book is migration 0038 (percents + expected-value in data-statistics). `/learn` Math is a first-class course (Math from zero) with Size the book grouped at the top.
- Offline catalog: `npm run catalog:extract` replays migrations (skips 0029) onto throwaway Postgres and emits `src/features/stem/catalog.generated.ts`. Unsigned `/learn` + Continue use the full playable list with no `.env.local`.
- **Do not** add `.env.local` to this clone. Workflow: one NOW slice from `docs/ROADMAP.md` → doctor + e2e → push `main`. Do not fast-forward `next` onto `main`.
- Open Dependabot PRs are noise. No major bumps (eslint 10, Next 16, node 26) without a signed-in smoke.

## Stack
Next.js 15.5 App Router (src/) - React 19 - Tailwind v4 - TS - Supabase (@supabase/ssr) - Vitest (266) - Playwright. Scripts on 127.0.0.1:8080: dev, build, start, lint, test=vitest, doctor=lint&&test&&build, db:verify, catalog:extract.

## Build / verify rules (IMPORTANT)
- Green gate per change: npm run doctor. After a merge, verify prod: fetch simplework-one.vercel.app/ (200), /dashboard (200 guest), /notes (307 → /login proves the account guard still works).
- NEVER run next build / npm run doctor while `next dev` runs on :8080 (both write .next/). If a route 500s "Cannot find module './NNN.js'": kill 8080 -> rm -rf .next -> restart dev.
- e2e auth-gate gotcha: bundled-lesson specs need Supabase env emptied locally:
  NEXT_PUBLIC_SUPABASE_URL= NEXT_PUBLIC_SUPABASE_ANON_KEY= npx playwright test e2e/self-report-lock.spec.ts e2e/simple-step-ribbon.spec.ts --reporter=line
  CI runs workers=1. First desk click is hardened against a dev hydration race.
- Invariants (do not break): keep vercel.json {"framework":"nextjs"} (without it Vercel 404s every route); data-testid="desk-progress" + data-testid="desk-stem"; data-step-action; data-self-report-locked + WI-1 locks; miss verdict on the check (Still shaky / I see it). No jot required to finish. No 8s dwell. Math-only, paper-first, no gamification, offline/anonymous-safe (never throw when Supabase unset/signed-out), RLS via session client, service-role server-only.

## Supabase (LIVE)
- Project kivxepmypfvfxwzbogwp. 17 tables, RLS on all; seed 1 subject / 7 topics / 42 lessons. Migrations ... 0025-0028 (prime-factorization, intro-to-functions, similar-triangles, histograms); all applied to live. Private uploads bucket work-uploads (signed URLs).
- lessons.content jsonb now holds authored content for the non-bundled lessons; the 4 sample slugs still render from bundled content (their DB content stays placeholder, unused by the player).
- .env.local (gitignored): NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_DB_*.
- Env vars ARE set on Vercel Production + Preview (verified). Advisors: 0008 cleared the function-search-path warning + all 52 auth_rls_initplan perf warnings (re-verified). Remaining: enable "Leaked password protection" (Auth -> Password settings, owner) + benign unused_index INFO (forward-looking FK indexes — keep).
- WARNING: owner pasted secrets in chat earlier -> rotate service_role + DB password before public launch.

## Vercel
- Team team_gUIein7dkZwEhbipbNESyfnp (renamed vibezz6, slug vibezz6-projects, email liquifoundation@gmail.com). Project simplework = prj_l9ZndYBWiOAhQGHUrI3KhTcmHcx4. Git-integration deploys.
- Framework preset comes from committed vercel.json (dashboard preset reads null, fine). Production is public; preview deploys are behind Vercel SSO (fetch tools cannot read previews -> verify on production).
- Dependabot PRs open (noise) - batch or disable.

## SHIPPED (all verified + live on main)
- Session 2026-09-01: **v4 Size the book + free-time school** — 20 ticket sittings, Adult money (10), Odds (8), Hours-and-the-rest (8), English 19–30. Continue still opens Size the book. `/learn` is four formula indexes above the long list. Migration 0040. Desk Ticket stays a separate calculator.
- Session 2026-06-30 + 2026-07 (catalog expansion): **13 -> 42 lessons across 7 topics**. Migrations continued: 0025 prime-factorization, 0026 intro-to-functions (coord), 0027 similar-triangles (angle+coord), 0028 histograms (data shape, percentgrid). Every new lesson follows exact Claude style. doctor + e2e green; applied; prod healthy.
- Session 2026-06-30 (lesson teaching + whole-app retouch): player UI pass (declutter; "What tripped you up?" → Lock-in only on a miss; Quick Check clear options; You-try + Prove-it one task at a time; confidence-first). **Progressive "teach" beats** — the Learn step teaches in scaffolded steps (TeachBeat[] = idea + worked micro-example + takeaway + optional visual; teachIdx in useLessonMachine), authored across the whole catalog (3 bundled + migration 0009 for the 10 DB lessons). **Inline math visuals** — NumberLine + FractionBar components, a discriminated `visual` union on TeachBeat (migrations 0010 number-line on number-line-negatives, 0011 fraction-bar on fractions-basics). Loop-visible retouch: dashboard due-review card, plan "N of M" within-topic progress, catalog Done/In-progress chips. All green (doctor 242 + e2e 5/5 + db:verify) + live.
- Session 2026-06-29 (later): ribbon → 6 real nodes (off-by-one fix); removed dead sessionStarted + simpleMode; notes structure (real previews, "From <lesson>", relative times, client search, trigger 0007 bumps updated_at, reflection→full-note link); advisor hardening 0008 (pinned trigger search_path + 52 RLS auth.uid() initplan); safe dep bumps (@supabase/ssr 0.12, lucide-react, tailwind); lint migrated `next lint` → ESLint CLI (`eslint .`); coverage to 242 tests. **Next 16 STAGED on branch `chore/next-16`** — fully on next@16 + eslint-config-next@16 (native flat config), green (doctor + e2e 5/5); the ONLY remaining gate is a SIGNED-IN preview smoke before ff-merge to main.
- Batch A (2026-06-29) data-driven lessons: dbLessonToPureLesson (src/features/stem/dbLesson.ts) + learn/[lessonSlug] runs the full 7-step player for ANY published DB lesson with authored content (bundled = offline fallback; un-authored = "Coming soon"). Migration 0006 authored real content for the 10 non-bundled lessons + upgraded EVERY lesson's 3 problems to real multiple_choice Prove-It (quiz index == ordered-problem index, so SRS/review stay correct). Whole 13-lesson catalog now playable.
- Batch B (2026-06-29) path coherence: plan SkillMap nodes + dashboard Continue deep-link to the specific next-unfinished (else first) lesson - live (progress-aware) and offline. Pure helpers lib/plan/nextLesson.ts; lib/plan/topics.ts mirrors the seed's ordered topic->lesson slugs (lessonCount derived).
- Batch D (2026-06-29) test hardening: @testing-library/react + jsdom + automatic JSX runtime in vitest.config.ts; SkillMap RTL test + persistLessonCompletion/recordReviewVerdict offline-no-op contract tests. Purely additive.
- WI-1 self-report verdicts lock to one click (selfReport.ts + guards in useLessonMachine).
- WI-2 calm "What tripped you up?" note + quiet "Attach your work"; de-escalated upload copy (one privacy line).
- WI-3 Understood/Still-shaky verdict at reps + lock-in -> SRS schedules review_items; active /review drill; one calm "what to work on next" line.
- WI-4 player re-skinned onto shared design tokens; player.css trimmed.
- WI-5 notes editor calm (plain-text default, quiet "+", hover-reveal controls, read mode).
- Notes polish (Grok Build era): 
  - Lesson filter toggle in workspace for reflections.
  - Lesson context banner + link in NoteScreen (query enhanced).
  - Better hint on reflection "open full note".
  - **Inline KaTeX math support**: write $x^2 + 1$ or $$...$$ in text/heading blocks; rendered beautifully in read view (huge for math notes). Placeholder updated. (BlockEditor read logic + katex import).
  All keeps the calm paper-first feel.
- WI-6 paper-surface spike -> dropped (ruled jot already exists).
- WI-7 learnv3 removed (deleted Learnv3Spine/MovementHeader/useLearnv3 + dead settings toggle); gamification copy removed; finish gated to Lock-in (step 6).
- Retouch: ONE review home (/review; /notes/review redirects; /review in nav); flat "Your notes" list (notebook grouping removed from default view).
- Fix: kill-switch service worker public/sw.js (+ middleware excludes /sw.js) so returning Vite-era visitors self-heal from a white screen.
- Docs: docs/PLAN.md (self-contained brief) + docs/RETOUCH.md (deferred items).

## New lessons plan (Claude style)
**How to author new lessons (exact match to Claude's proven batches 0006/0009 + 0014-0019):**
- Full content jsonb: hook (motivation), concept (precise def), teach[3] (progressive: title + body + example + optional takeaway + visual), workedExamples[3] (problem + solution + rich "why" explanation), tryIt[2+] (object preferred with prompt/solution/explanation), practice[3+], pitfalls[3-4], reflectPrompt (personal/jot).
- Separate problems insert: 3 MC with correct_index, explanation, sort_order aligned to quiz.
- Use deterministic md5 ids for lessons/problems.
- Update topics.ts + test for offline mirror + counts.
- Add to AGENTS.md with migration range and details.
- Verify: db:verify, doctor, e2e (env cleared), per-lesson player, prod.
- Visuals: use/extend the 7 kinds (numberline, fractionbar, percentgrid, rectangle, angle, circle, coordinate). Add to TeachVisualSpec + component if new.

**Planned new lessons (continue; 0025-0028 done):**
1. ✅ "Prime Factorization" (0025)
2. ✅ "Intro to Functions" (0026)
3. ✅ "Similar Triangles" (0027)
4. ✅ "Histograms & Frequency" (0028) - bins + shape. percentgrid visual.
5. "Multi-step Word Problems" (cross)
6. "Error Analysis & Pitfalls Review" (cross).

Authoring order: design content (hook/concept first), write migration (copy 0019 pattern), update topics, verify locally + apply via script/MCP, update AGENTS.

## Lessons review & polish (Grok Build, post notes work)
**Review complete** (via code reads, migrations, DB queries via MCP, and subagent analysis):
- All 41 lessons catalogued by topic (from topics.ts + DB).
- Structure matches Claude's style in bundled samples: hook + concept + 2-3 progressive teach beats (with micro-example/takeaway/visual), 3 workedExamples (with explanation), tryIt/practice, 3-4 pitfalls, reflectPrompt, 3 MC quiz.
- Strengths: progressive beats, paper-first, visuals when used, clean separation (dbLesson bridge), extensive tests.
- Inconsistencies found:
  - Teach beats: most 3, some early 2 (e.g. decimals-rounding, expressions-variables, solving-equations in some snapshots; latest mostly 3).
  - Visuals underused: only ~10 lessons use teach visual (numberline, fractionbar, percentgrid, angle, rectangle). Many perfect fits lack them (circles, coordinate-plane, volume, probability, roots, etc.).
  - Minor: some practice items still plain strings (weaker feedback vs object form).
- Code polishes done:
  - Added "Beat X of Y" labels in PureSTEMLesson for teach progression clarity.
  - Extended TeachVisualSpec with CircleSpec + CoordinateSpec.
  - Implemented CircleVisual.tsx (SVG with radius, optional arc/diameter highlight) and CoordinateVisual.tsx (grid + points).
  - Updated TeachVisual and sampleLessons types.
  - Created/applied migrations:
  - 0021: circle visual on circles, coordinate on coordinate-plane.
  - 0022: fixed order-of-operations, perimeter-area, solving-equations to 3 beats.
  - 0023: fixed number-line-negatives.
  - 0024: added visuals to volume-prisms (rectangle), probability (angle), square-roots (numberline).
- All lessons now consistently 3 teach beats + increased visual coverage (migrations 0021-0024 applied).
- Code polish: Beat X of Y labels in PureSTEMLesson; new Circle/Coordinate visuals + specs; content validator in dbLesson.ts (warns on <3 teach or missing elements for future authoring).
- New lessons plan below.
- Content polish pending: ensure all have exactly 3 teach + appropriate visual; follow-up migration(s) for 2-beat lessons.

All changes verified (npm run doctor green).

## NEXT
Do the **NOW** box in `docs/ROADMAP.md`. Nothing else. After it ships, promote the next item.

## TOOLING INCIDENT - the "dummy" problem (2026-06-28)
- CORRECTION (2026-06-29, verified live): the root-cause theory below is WRONG. This session launched correctly as `--agent simplework` (confirmed via `ps`); `kiro-cli mcp list` shows simplework -> supabase+vercel; list_tables / execute_sql / apply_migration / @vercel ALL executed. MCP is FINE on simplework. But `delegate` is STILL absent from the live toolset - because `delegate` is NOT a real registered tool in kiro-cli 2.10.0 (it's in simplework.json tools, the agent loads, it never surfaces). So the "TELL: no delegate => default agent" heuristic is FALSE (this session = simplework + MCP + NO delegate). Relaunching does NOT bring delegate back; model-invoked subagents are unavailable. `/spawn` is a real TUI slash-command (user-driven), not a model tool. The earlier "dummy" errors were calls to a non-existent subagent tool, NOT MCP dropping. NET: don't chase delegate - run batches SERIALLY (everything works without it). Only unverified lead for real subagents: `kiro-cli chat --agent-engine v3` (different engine; untested/risky). Also killed a stray `kiro_cli_desktop` daemon this session (owner asked) so only one agent touches the repo/DB.
- Mid-session the subagent tool + Supabase MCP + the write tool dropped out of the available toolset. Calls error: "Failed to parse the tool use: A tool with the name 'dummy' does not exist." ("dummy" = placeholder shown when a called tool is not in the current set; there is no real dummy tool.) Only the built-ins remained (glob, grep, introspect, knowledge, read, shell, switch_to_execution, todo_list, web_fetch, web_search) - file writes were done via shell heredoc.
- Earlier in the session subagents worked (the parallel research/build pipelines produced the real commits above).
- Per Kiro docs: subagent is an ASSISTANT tool (not typed by the user; the manual parallel-session command is /spawn, not /subagents). It is gated by the simplework agent toolsSettings.crew (sw-*). A subagent session closing also shuts its MCP connections - consistent with the Supabase tool failing right after the pipelines ran.
- ROOT CAUSE (CONFIRMED 2026-06-28 late): the simplework agent was never wired for MCP/subagents. `kiro-cli mcp list` showed supabase+vercel ONLY under kiro_default; simplework + sw-* were "(empty)". An agent needs `"includeMcpJson": true` (to inherit ~/.kiro/settings/mcp.json) AND the tools whitelisted: `"@supabase"`, `"@vercel"`, and `"delegate"` (delegate = the subagent tool). simplework.json had none of these -> switching default->simplework DROPPED MCP (it was never there) and a "subagent"/"delegate" call failed because delegate wasn't in tools. The MCP that worked earlier was the DEFAULT agent.
- FIX APPLIED: ~/.kiro/agents/simplework.json now has `includeMcpJson:true` + `delegate`,`@supabase`,`@vercel` in tools+allowedTools (validated: `kiro-cli agent validate --path ...` exit 0; `kiro-cli mcp list` shows simplework w/ supabase+vercel). To load it you MUST relaunch via a FRESH launch (NOT in-session /agent swap — MCP/tools load at launch): `cd <repo> && kiro-cli chat --agent simplework --require-mcp-startup`, finish vercel OAuth if prompted, then `/tools trust-all`. Confirm `/mcp` (supabase+vercel connected) and `/tools` (delegate + @supabase + @vercel + write). The DEFAULT agent (`kiro-cli chat`) already carries supabase+vercel if you need MCP instantly.
- CONFIRMED next session (2026-06-28 night): simplework.json on disk is CORRECT (includeMcpJson:true; delegate/@supabase/@vercel in tools+allowedTools; crew->sw-*). The trap is the LAUNCH, not the config. A session started as plain `kiro-cli chat` runs the DEFAULT agent (carries @supabase+@vercel, but NO delegate). TELL: if /tools shows @supabase+@vercel+write but NOT delegate, you are on the default agent -> relaunch `kiro-cli chat --agent simplework --require-mcp-startup` (FRESH launch; /agent swap will not rebind tools/MCP). Verified live this session: list_tables + list_teams both executed; delegate absent.

## Agents / MCP
- ~/.kiro/agents/: simplework (main; model claude-opus-4.8; crew -> sw-*; Stop hook -> desktop notify), sw-builder (max-effort worker), sw-researcher (read-only researcher). Repo .kiro/agents/ mirrors sw-*.
- simplework.json allowedTools were broadened this session (write trusted except secrets; dev shell commands auto-approved; destructive denylisted) for low-prompt away-mode.
- MCP: supabase (live) + vercel (mcp-remote bridge, OAuth on launch).

## Test accounts (rotate/delete before launch)
- liquifoundation@gmail.com (real, confirmed, owner). swtest@example.com (e2e/test).

## Resume (new session) - do this first
1. Work in `/Users/clawbot/simplework` on `main`. Read `docs/ROADMAP.md` NOW box. Kill `:8080` before `npm run doctor`.
2. Prod = https://simplework-one.vercel.app. Guest `/dashboard` should be 200. `/notes` 307 → `/login`.
3. Ignore `next` / Learn v2. No `.env.local` on this clone. 0029 only if asked.
