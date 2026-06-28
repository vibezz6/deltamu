# AGENTS.md — Simplework (state + handoff)

> Auto-loaded by Kiro. Read this first after any restart so you're not re-deriving context.

## What this is
Simplework: a calm, **paper-first, math-only** deep-work study web app. Flow: account → onboarding (terms+name) → low-stakes **calibration** → **skill-map plan** → **deep-work lesson player** (7-node ribbon, sealed Prove It, count-up stopwatch) → **work upload** (private photos) → **notes** (Notion/Apple-Notes block editor) → **dashboard**. Design = **"Ink & Paper"** (warm paper / soft charcoal, deep indigo accent), no gamification.

## Repo / branches
- Path: `/Users/clawbot/liqui/projects/simplework`
- **Active branch: `next`** (the Next.js + Supabase rebuild — the real product). HEAD ≈ `96e8bfd`.
- `main` = the OLD Vite app (tag `v1.0.0-vite`, commit `8a0957d`) — kept as a fallback. Do NOT clobber it without explicit OK.
- Remote: `https://github.com/vibezz6/simplework.git` (private). `next` is pushed.

## Stack
Next.js 15.5 App Router (src dir) · React 19 · Tailwind v4 (@tailwindcss/postcss) · TypeScript · Zustand · Vitest (94 tests) · Playwright. Scripts: `dev`/`build`/`start` on `127.0.0.1:8080`, `lint`=next lint, `test`=vitest, `doctor`=lint&&test&&build, `db:verify`=embedded-postgres migration check, `version:bump`.

## Build/verify rules (IMPORTANT)
- Green gate per change: `npm run doctor` (lint && test && build) + `npm run db:verify`.
- ALWAYS screenshot-verify UI changes (temp Playwright spec → read image); green tests ≠ visually correct.
- **NEVER run `next build` / `npm run doctor` while `next dev` is running on :8080** — both write `.next/` and it corrupts the dev server ("Cannot find module './543.js'"). Fix: kill 8080 → `rm -rf .next` → restart dev. Kill dev before doctor, restart after.
- Invariants: keep `data-testid="simple-step-ribbon"`, the `learnv3` flag, math-only (no CS/Science surfaced), paper-first / no live scoreboard / sealed Prove It.

## Supabase (LIVE)
- Project `kivxepmypfvfxwzbogwp` (region us-west-2). URL `https://kivxepmypfvfxwzbogwp.supabase.co`.
- 17 tables, **RLS on every table**; seed = 1 Math subject / 6 topics / 13 lessons / 39 problems. Migrations `0001`–`0005` applied (schema, RLS, storage bucket `work-uploads`, math seed, security hardening). Private uploads via signed URLs only.
- `.env.local` (gitignored) holds `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_DB_*` (for `scripts/apply-remote-migrations.mjs`, which globs migrations + probes the pooler region).
- Remote DB reachable via HTTPS (the apply script uses the pooler) OR the **Supabase MCP** (preferred for SQL/queries now that it's connected).
- Advisors: 3 fixed via `0005`; **1 remaining** = enable "Leaked password protection" (dashboard: Authentication → Password settings).
- OWNER pasted secrets in chat → rotate `service_role` + DB password + `sb_secret_` before launch.

## Vercel
- Team `team_gUIein7dkZwEhbipbNESyfnp` ("dishwashersol's projects"); project `simplework` (`prj_l9ZndYBWiOAhQGHUrI3KhTcmHcx4`).
- `next` branch deploys as a **preview** (latest commit, READY) behind Vercel Deployment Protection. **Production = `main` = old Vite app.**
- TO MAKE NEXT THE OFFICIAL PRODUCTION APP (dashboard, owner-only settings I can't set via MCP):
  1. Settings → Build & Dev → **Framework Preset = Next.js** (currently `null`).
  2. Env vars for **Production** (+ Preview): the 3 Supabase vars from `.env.local`.
  3. Production branch = `next` (Settings → Git) OR merge `next`→`main`.
  4. Settings → Deployment Protection → OFF (or scoped) if real users must reach it without a Vercel login.
- Dependabot PRs are opening on the repo (noise; one preview errored) — consider disabling or batching.

## MCP / agents / skills
- `~/.kiro/settings/mcp.json`: `supabase` (live) + `vercel` (via `mcp-remote` bridge; OAuth on launch).
- Agents in `~/.kiro/agents/` (+ repo `.kiro/agents/`): `sw-builder` + `sw-researcher` (claude-opus-4.8 workers for the `subagent` tool), `simplework` (main agent: model pinned, crew→`sw-*`, **Stop hook → ~/.kiro/hooks/notify-done.sh** for desktop notifications).
- Notifications: run as `kiro-cli chat --agent simplework` (or `/agent swap simplework`) to enable the turn-end alert (sound + banner + bell). macOS must allow the terminal app to post notifications.
- Skills: `.agents/skills/` (Supabase + Postgres best-practices), symlinked into Kiro.

## Test account
`swtest@example.com` (onboarded). Password is in the session notes (throwaway — delete + rotate before launch).

## Intended workflow
Owner uses the app (Vercel once it's production, or localhost:8080); data persists to the shared Supabase regardless of the local dev port. Agent develops on a separate local dev. For risky DB experiments, use a **Supabase branch** (MCP `create_branch`) so owner data isn't touched.

## Open next steps
1. Make Vercel production = the Next app (the 4 dashboard steps above) + verify live signup→lesson→save with the test account.
2. Enable leaked-password protection; rotate the leaked secrets.
3. Optional: make `simplework` the default Kiro agent so notifications are automatic.
4. Deferred: real math curriculum, AI review of uploads, Pro tier.

## Resume (new session) — do this first
1. Likely launched via `kiro` (= `--agent simplework`) → notifications + same-model `sw-*` subagents are on. Use subagents liberally to move fast.
2. A `next dev` may be running on :8080 against the LIVE Supabase. If a route 500s with "Cannot find module './NNN.js'": kill 8080 → `rm -rf .next` → restart `npm run dev`. Never run `npm run doctor`/`next build` while dev is up.
3. CURRENT GOAL: make the Next app the OFFICIAL Vercel production deploy, then verify the live signup→onboarding→lesson→save loop and screenshot it.
   - Check state via the Vercel MCP: `list_deployments` for project `prj_l9ZndYBWiOAhQGHUrI3KhTcmHcx4`, team `team_gUIein7dkZwEhbipbNESyfnp`.
   - Owner-only dashboard toggles to request (I can't set via MCP): Framework Preset = Next.js, Supabase env vars on Production, Production branch = `next` (or merge `next`→`main`), Deployment Protection OFF.
   - I can do the `next`→`main` merge + trigger/verify deploys myself.
4. Live verification: recreate a confirmed test user via the Supabase admin API using `SUPABASE_SERVICE_ROLE_KEY` from `.env.local` (no stored password needed).
