# AGENTS.md — Simplework (state + handoff)

> Auto-loaded by Kiro. Read first after any restart. Last updated: 2026-06-28 (late).
> If anything here conflicts with the repo, trust the repo + `git log`.

## What this is
Simplework: a calm, paper-first, math-only deep-work study web app. Flow: account -> onboarding (terms+name) -> calibration -> skill-map plan -> deep-work lesson player (7-step: Learn, Check, Guided, You-try, Reps, Prove-it, Lock-in; work on paper, self-report) -> spaced-repetition review of misses -> notes + work uploads -> dashboard. Design = "Ink & Paper", NO gamification, offline/anonymous-safe.

## Repo / branches / deploy (CURRENT)
- Path: /Users/clawbot/liqui/projects/simplework. Remote: github.com/vibezz6/simplework (private).
- `next` = dev/preview lane. `main` = production. Both in sync at e7d2dea.
- `main` IS the Next.js app and IS live production (NOT the old Vite app; that is history at tag v1.0.0-vite / 8a0957d).
- Production URL (canonical, give the owner this): https://simplework-one.vercel.app  (auto-updates on every prod deploy). The `-vibezz6-projects` and `-git-main-` URLs are the same build; `-<hash>-` URLs are frozen per-deploy snapshots (ignore).
- Workflow: develop on `next` -> verify (npm run doctor + e2e) -> fast-forward merge next->main -> prod auto-deploys -> owner refreshes simplework-one. Owner data lives in Supabase and survives every redeploy. Owner works on simplework-one; agent works on `next`.

## Stack
Next.js 15.5 App Router (src/) - React 19 - Tailwind v4 - TS - Supabase (@supabase/ssr) - Zustand - Vitest (143 tests / 14 files) - Playwright. Scripts on 127.0.0.1:8080: dev, build, start, lint, test=vitest, doctor=lint&&test&&build, db:verify.

## Build / verify rules (IMPORTANT)
- Green gate per change: npm run doctor. After a merge, verify prod: fetch simplework-one.vercel.app/ (200) + /dashboard (-> 302 /login proves Supabase is wired into the build).
- NEVER run next build / npm run doctor while `next dev` runs on :8080 (both write .next/). If a route 500s "Cannot find module './NNN.js'": kill 8080 -> rm -rf .next -> restart dev.
- e2e auth-gate gotcha: bundled-lesson specs need Supabase env emptied locally:
  NEXT_PUBLIC_SUPABASE_URL= NEXT_PUBLIC_SUPABASE_ANON_KEY= npx playwright test e2e/self-report-lock.spec.ts e2e/simple-step-ribbon.spec.ts --reporter=line
  CI runs workers=1. The ribbon spec is hardened against a dev hydration race.
- Invariants (do not break): keep vercel.json {"framework":"nextjs"} (without it Vercel 404s every route); data-testid="simple-step-ribbon" (7 buttons) + "Step N of 7"; data-step-action; data-self-report-locked + WI-1 locks; WI-3 Understood control (data-understanding-locked); data-testid="lesson-stopwatch". Math-only, paper-first, no gamification, offline/anonymous-safe (never throw when Supabase unset/signed-out), RLS via session client, service-role server-only.

## Supabase (LIVE)
- Project kivxepmypfvfxwzbogwp. 17 tables, RLS on all; seed 1 subject / 6 topics / 13 lessons / 39 problems. Migrations 0001-0005. Private uploads bucket work-uploads (signed URLs).
- lessons.content is a jsonb column (mostly empty) -> home for richer per-lesson content with NO schema change (see Batch A).
- .env.local (gitignored): NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_DB_*.
- Env vars ARE set on Vercel Production + Preview (verified). Advisor remaining: enable "Leaked password protection" (Auth -> Password settings).
- WARNING: owner pasted secrets in chat earlier -> rotate service_role + DB password before public launch.

## Vercel
- Team team_gUIein7dkZwEhbipbNESyfnp (renamed vibezz6, slug vibezz6-projects, email liquifoundation@gmail.com). Project simplework = prj_l9ZndYBWiOAhQGHUrI3KhTcmHcx4. Git-integration deploys.
- Framework preset comes from committed vercel.json (dashboard preset reads null, fine). Production is public; preview deploys are behind Vercel SSO (fetch tools cannot read previews -> verify on production).
- Dependabot PRs open (noise) - batch or disable.

## SHIPPED (all verified + live on main)
- WI-1 self-report verdicts lock to one click (selfReport.ts + guards in useLessonMachine).
- WI-2 calm "What tripped you up?" note + quiet "Attach your work"; de-escalated upload copy (one privacy line).
- WI-3 Understood/Still-shaky verdict at reps + lock-in -> SRS schedules review_items; active /review drill; one calm "what to work on next" line.
- WI-4 player re-skinned onto shared design tokens; player.css trimmed.
- WI-5 notes editor calm (plain-text default, quiet "+", hover-reveal controls, read mode).
- WI-6 paper-surface spike -> dropped (ruled jot already exists).
- WI-7 learnv3 removed (deleted Learnv3Spine/MovementHeader/useLearnv3 + dead settings toggle); gamification copy removed; finish gated to Lock-in (step 6).
- Retouch: ONE review home (/review; /notes/review redirects; /review in nav); flat "Your notes" list (notebook grouping removed from default view).
- Fix: kill-switch service worker public/sw.js (+ middleware excludes /sw.js) so returning Vite-era visitors self-heal from a white screen.
- Docs: docs/PLAN.md (self-contained brief) + docs/RETOUCH.md (deferred items).

## NEXT: big-improvement roadmap (planned, not started)
- Batch A - data-driven lessons (HIGH / L / MED risk). Only ~3 bundled sample lessons run the player; seeded DB lessons show "Coming soon". Build dbLessonToPureLesson(lesson, problems) (map lessons.content jsonb -> concept/worked-examples/try/practice; problems -> Prove-It), wire learn/[lessonSlug]/page.tsx to run the player for any published DB lesson (bundled set = offline fallback), author content for seeded lessons via a migration. Keep Prove-It->problem mapping consistent for SRS. Unlocks the whole catalog.
- Batch B - learning-path coherence (MED-HIGH / M / LOW). Plan SkillMap nodes link to generic /learn and "choose next" dumps at /plan. Deep-link plan + dashboard to the specific next lesson; tighten onboarding->calibration->plan->study-next->review. Files: features/plan/SkillMap.tsx, lib/plan/*, features/dashboard/queries.ts resolveContinue.
- Batch C - core-loop polish + mobile + a11y (MED / M / MED). Finish RETOUCH items (ribbon off-by-one in StageRail.tsx; cut restate gate / "Slow down" intervention banners / adaptive dwell); responsive player; a11y pass. Guard the e2e selectors.
- Batch D - quality hardening (MED / M / LOW). Add @testing-library/react + jsdom; cover persistLessonCompletion, /review recordReviewVerdict, auth callback, notes autosave. Purely additive.
- Parallelize A || B || D (independent files), then C. Was about to start Batch B solo when tooling dropped.

## TOOLING INCIDENT - the "dummy" problem (2026-06-28)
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
1. Update Kiro CLI if an update is available. Launch on the simplework agent. Run /mcp + /tools to confirm subagent + Supabase/Vercel + write are back (see TOOLING INCIDENT). If not, restart again.
2. State: next & main at e7d2dea; prod = simplework-one.vercel.app (fetch to confirm 200). A next dev may be on :8080 (kill before any doctor/build).
3. GOAL: execute the big-improvement roadmap. Use subagents on disjoint files: A || B || D, then C. Safest first win = Batch B; biggest unlock = Batch A (needs Supabase MCP/DB to author + verify lessons.content).
4. Per batch: build on next, npm run doctor + relevant e2e, independent audit subagent, ff-merge next->main, verify prod. No schema changes unless justified (Batch A uses existing lessons.content jsonb).
5. Pending ops: enable Supabase leaked-password protection; rotate the secrets pasted in chat.
