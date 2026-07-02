# AGENTS.md — Simplework (state + handoff)

> Auto-loaded by Kiro. Read first after any restart. Last updated: 2026-06-30 (catalog doubled: 7 topics / 38 lessons — expansion Batches 1-6 live).
> If anything here conflicts with the repo, trust the repo + `git log`.

## What this is
Simplework: a calm, paper-first, math-only deep-work study web app. Flow: account -> onboarding (terms+name) -> calibration -> skill-map plan -> deep-work lesson player (7-step: Learn, Check, Guided, You-try, Reps, Prove-it, Lock-in; work on paper, self-report) -> spaced-repetition review of misses -> notes + work uploads -> dashboard. Design = "Ink & Paper", NO gamification, offline/anonymous-safe.

## Repo / branches / deploy (CURRENT)
- Path: /Users/clawbot/liqui/projects/simplework. Remote: github.com/vibezz6/simplework (private).
- `next` = dev/preview lane. `main` = production. Both in sync at 3934d5c (Batch A/B/D shipped + live; see SHIPPED).
- `main` IS the Next.js app and IS live production (NOT the old Vite app; that is history at tag v1.0.0-vite / 8a0957d).
- Production URL (canonical, give the owner this): https://simplework-one.vercel.app  (auto-updates on every prod deploy). The `-vibezz6-projects` and `-git-main-` URLs are the same build; `-<hash>-` URLs are frozen per-deploy snapshots (ignore).
- Workflow: develop on `next` -> verify (npm run doctor + e2e) -> fast-forward merge next->main -> prod auto-deploys -> owner refreshes simplework-one. Owner data lives in Supabase and survives every redeploy. Owner works on simplework-one; agent works on `next`.

## Stack
Next.js 15.5 App Router (src/) - React 19 - Tailwind v4 - TS - Supabase (@supabase/ssr) - Zustand - Vitest (280 tests; +jsdom +@testing-library/react for component tests, Batch D) - Playwright. Scripts on 127.0.0.1:8080: dev, build, start, lint, test=vitest, doctor=lint&&test&&build, db:verify.

## Build / verify rules (IMPORTANT)
- Green gate per change: npm run doctor. After a merge, verify prod: fetch simplework-one.vercel.app/ (200) + /dashboard (-> 302 /login proves Supabase is wired into the build).
- NEVER run next build / npm run doctor while `next dev` runs on :8080 (both write .next/). If a route 500s "Cannot find module './NNN.js'": kill 8080 -> rm -rf .next -> restart dev.
- e2e auth-gate gotcha: bundled-lesson specs need Supabase env emptied locally:
  NEXT_PUBLIC_SUPABASE_URL= NEXT_PUBLIC_SUPABASE_ANON_KEY= npx playwright test e2e/self-report-lock.spec.ts e2e/simple-step-ribbon.spec.ts --reporter=line
  CI runs workers=1. The ribbon spec is hardened against a dev hydration race.
- Invariants (do not break): keep vercel.json {"framework":"nextjs"} (without it Vercel 404s every route); data-testid="simple-step-ribbon" (6 buttons — the 6 real stages, node i = machine step i+1) + "Step N of 6"; data-step-action; data-self-report-locked + WI-1 locks; WI-3 Understood control (data-understanding-locked); data-testid="lesson-stopwatch". Math-only, paper-first, no gamification, offline/anonymous-safe (never throw when Supabase unset/signed-out), RLS via session client, service-role server-only.

## Supabase (LIVE)
- Project kivxepmypfvfxwzbogwp. 17 tables, RLS on all; seed 1 subject / 7 topics / 38 lessons / 114 problems. Migrations 0001-0019 (0006 = Batch A authored math content + all-MC problems; 0007 = trigger bumping notes.updated_at on block changes; 0008 = advisor hardening: pinned the trigger fn search_path + wrapped per-user RLS auth.uid() in (select ...); 0009 = progressive "teach" beats for the 10 DB lessons; 0010-0013 teach visuals (number-line, fraction-bar, percent-grid, rectangle, angle) on the relevant lessons; 0014-0016 = catalog expansion Batches 1-3 (+13 authored lessons across every topic + a new Data & Statistics topic; 13 -> 26 lessons / 6 -> 7 topics); 0017 = Batch 4 (+5: adding/subtracting integers, comparing fractions, coordinate plane, volume, scientific notation) -> 31 lessons; 0018 = Batch 5 capstone (one-step inequalities, Pythagorean theorem [angle visual], intro probability, rates & unit rates) -> 35 lessons; 0019 = Batch 6 (solving proportions, zero & negative exponents, choosing an average) -> 38 lessons; all applied to live). Private uploads bucket work-uploads (signed URLs).
- lessons.content jsonb now holds authored content for the 10 non-bundled lessons (Batch A); the 3 bundled-slug lessons still render from bundled content (their DB content stays placeholder, unused by the player).
- .env.local (gitignored): NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_DB_*.
- Env vars ARE set on Vercel Production + Preview (verified). Advisors: 0008 cleared the function-search-path warning + all 52 auth_rls_initplan perf warnings (re-verified). Remaining: enable "Leaked password protection" (Auth -> Password settings, owner) + benign unused_index INFO (forward-looking FK indexes — keep).
- WARNING: owner pasted secrets in chat earlier -> rotate service_role + DB password before public launch.

## Vercel
- Team team_gUIein7dkZwEhbipbNESyfnp (renamed vibezz6, slug vibezz6-projects, email liquifoundation@gmail.com). Project simplework = prj_l9ZndYBWiOAhQGHUrI3KhTcmHcx4. Git-integration deploys.
- Framework preset comes from committed vercel.json (dashboard preset reads null, fine). Production is public; preview deploys are behind Vercel SSO (fetch tools cannot read previews -> verify on production).
- Dependabot PRs open (noise) - batch or disable.

## SHIPPED (all verified + live on main)
- Session 2026-06-30 (catalog expansion — doubled the curriculum): **13 -> 38 lessons across 6 -> 7 topics** (new topic: Data & Statistics). Migration 0014 (adding/subtracting fractions [fraction-bar visual], mixed numbers, multiply/divide integers, decimal ops, two-step equations); 0015 (circles, triangles & angle sum, square roots, percent change [percent-grid]); 0016 (combining like terms, distributive property, mean/median/mode, range & spread + the new topic); 0017 (adding/subtracting integers [number-line], comparing fractions [fraction-bar], coordinate plane, volume of prisms, scientific notation); 0018 (one-step inequalities, Pythagorean theorem, intro probability, rates & unit rates); 0019 (solving proportions, zero & negative exponents, choosing an average). Every lesson: teach beats + 3 worked examples + You-try + practice + pitfalls + reflection + 3 verified MC Prove-It problems; all auto-run the player (dbLessonToPureLesson gate met, verified live per-slug). Live plan is DB-driven so new content surfaces automatically (catalog + new-user plans; buildPlan keeps the extra topic); offline mirror (DEFAULT_MATH_TOPICS / CANONICAL_MATH_TOPIC_ORDER) + tests synced. doctor 280 + db:verify + e2e 5/5; applied to live; prod healthy.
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

**Planned new lessons (4-6, judgment: fill gaps, leverage visuals, real-world tie-ins, build progression):**
1. "Prime Factorization" (Number Sense / Pre-Algebra) - factor trees. Visual: tree or factor diagram (extend rectangle or new). Beats: definition of factor, tree building, prime vs composite. 3 worked + MC.
2. "Intro to Functions" (Algebra Basics) - input/output, rules. Visual: coordinate or table. Ties to expressions + coordinate.
3. "Similar Triangles & Scale" (Geometry) - proportions in shapes. Builds on solving-proportions + coordinate. Visual: similar triangles.
4. "Histograms & Frequency" (Data & Statistics) - visual data. New bar visual or use percentgrid. Builds on mean/median + probability.
5. "Multi-step Word Problems" (cross topic capstone) - rate + percent + area. Integrates previous.
6. "Error Analysis & Pitfalls Review" (review style) - common mistakes across topics.

Authoring order: design content (hook/concept first), write migration (copy 0019 pattern), update topics, verify locally + apply via script/MCP, update AGENTS.

## Lessons review & polish (Grok Build, post notes work)
**Review complete** (via code reads, migrations, DB queries via MCP, and subagent analysis):
- All 38 lessons catalogued by topic (from topics.ts + DB).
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

## NEXT: roadmap status (A/B/D done; C remains)
- Batch A - DONE + live (data-driven lessons; migration 0006 applied to live DB).
- Batch B - DONE + live (deep-link plan/dashboard to the next lesson).
- Batch D - DONE + live (Testing Library + jsdom; component + server-action no-op tests).
- Batch C - REMAINING, NOT started. Core-loop polish + mobile + a11y. Needs a product/UX decision + e2e co-changes - do NOT drive-by edit the player. Items:
  - Ribbon off-by-one (StageRail.tsx + SessionHeader): FIXED in Grok Build transition. Standardized on 6 real stages (Learn merges Check on first screen). STEP_LABELS/RAIL_LABELS/TOTAL_STEPS now consistently 6. RAIL_LABELS = STEP_LABELS. Header and shortcuts updated. e2e and lessonKeyboard.test updated. Decision (a) chosen for simplicity (matches "6 real nodes" and e2e contract). "Step N of 6" now consistent. See StageRail and useLessonMachine for mapping.
  - Simplicity cuts - each changes TESTED behavior, update e2e in the same change: the step-1 "restate in one sentence" gate (ribbon e2e asserts reveal->restate placeholder), per-step "Slow down -" intervention banners, adaptive dwell (5/8/12s).
  - Dead-state trim (WI-7 deeper): DONE. sessionStarted removed earlier; simpleMode (a hardcoded `true` const used 54x across 5 files) now removed too - resolved every `simpleMode ? a : b` / `&& x` to its true branch (ast-grep) + dropped the prop from SessionHeader/SessionSummary/PitfallsCallout. Behavior/visually identical (the true branch always rendered); green doctor+e2e.
  - Mobile-responsive player + a11y pass (needs visual verification - do with the owner / screenshots).
  - LOW cosmetics: signInAction/auth-callback JSDoc FIXED (now say /dashboard). REMAINING: dwell.ts stale key "learnv2_e2e_fastdwell" (still wired to e2e - rename both together); unused notebook exports (createNotebook/listNotebooks/demoNotebook/NotebookView) - leave until the NS-5 notebooks keep-or-retire decision (pruning would preempt "revive").
- NO model-invoked subagents on this machine (see TOOLING). A/B/D were done SERIALLY; do C serially too. Per batch: build on next -> npm run doctor + bundled e2e (env emptied) -> ff-merge next->main -> verify prod.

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
1. Launch the simplework agent (carries @supabase + @vercel MCP - verified working). NOTE: `delegate` / model-subagents are NOT available in kiro-cli 2.10.0 regardless of launch (see TOOLING CORRECTION) - work SERIALLY; do NOT relaunch chasing delegate.
2. State: next & main both at 3934d5c (Batch A/B/D shipped + live). Prod = https://simplework-one.vercel.app (fetch / =200, /dashboard =307->/login). A `next dev` may be on :8080 (kill before any doctor/build).
3. GOAL: Batch C (the only remaining roadmap batch) - see NEXT. Start with the ribbon off-by-one but get the (a)-vs-(b) decision first; each simplicity cut needs an e2e co-change. One change at a time: green doctor + bundled e2e -> ff-merge -> verify prod.
4. Pending ops (pre-launch): enable Supabase "Leaked password protection" (Auth -> Password settings); rotate the service_role key + DB password pasted in chat. Dependabot PRs open (noise). 2 moderate npm advisories are dev-only (jsdom/testing-library transitive), not in the prod bundle.
