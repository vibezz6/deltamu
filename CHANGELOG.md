# Changelog

All notable changes to Simplework are documented here. Version numbers match `package.json`.

## [1.1.0-next.0] - Unreleased

Foundation rebuild onto Next.js. The app is being rebuilt from a Vite +
React-Router + Zustand + localStorage SPA into a Next.js 15 (App Router) +
Supabase web app in the Ink & Paper design (deep-indigo accent), math-only.

- Phase 0: clean Next.js 15 App Router + TypeScript + Tailwind v4 scaffold.
- Ink & Paper design tokens (paper canvas, ink text, deep-indigo accent), Inter +
  JetBrains Mono via `next/font`, light/dark themes.
- Reskinned UI primitives: Button, Card, Field, Modal.
- Minimal landing page, placeholder `/login`, and a math-only `/learn` home.
- Phase 1: Supabase plug-in-ready foundation (no live project yet). `@supabase/ssr`
  browser/server/service client layer (service-role key is `server-only`), root
  middleware for session refresh (no route guards yet), and a calm "connect
  Supabase" state on the sign-in surface when env is unset.
- Versioned Postgres migrations under `supabase/migrations`: 17 tables (4 content
  + 13 per-user), indexes, `updated_at` triggers, default-deny RLS (content
  read-all/no-write, per-user owner-only), a private `work-uploads` Storage bucket
  with per-user folder policies, and a `handle_new_user` profile trigger.
- Hand-written `Database` types, `.env.example` + `SETUP.md`, and a no-Docker SQL
  validator (`npm run db:verify`) that applies the migrations on embedded-postgres.
- Release-gate tooling now documents and runs env-injected `doctor`, DB verification,
  bundled lesson e2e with Supabase public env cleared, and production smoke checks.
- Lesson player rail now keeps all six stages finger-tappable on phones and exposes
  clearer step/lock-state names to assistive tech.
- Mobile app shell now uses calmer phone spacing, keeps account controls from
  crowding the masthead, and protects the mobile nav disclosure with component tests.
- Review queue writes now deduplicate on `user_id, problem_id` at the database
  layer and use owner-scoped upserts to avoid duplicate due items under retries.
- Account deletion now removes the owner's private upload objects before deleting
  auth/table data, also sweeps owner-prefixed Storage objects that lost metadata,
  and stops if Storage cleanup fails.
- The scoped env/agent launcher now avoids decrypted temp env files, preserves
  argument forwarding when sourced, and keeps anonymous e2e scripts stable by
  clearing Supabase public env and running Playwright serially.
- The lesson player and live auth still arrive in later phases. The prior release
  is preserved on `main` and tag `v1.0.0-vite`.

## [1.0.0] - 2026-06-28

Initial release. A local-first, paper-first deep-work study workspace for STEM, curated down from the Simple Mode of its parent project into a focused standalone product.

- Pick a track — Math, CS, or Science — and lock into one focused block.
- Paper-first sessions: the screen sets up the idea, then gets out of the way.
- Sealed "Prove It": commit to an answer before seeing whether it was right.
- Quiet by default: no live scoreboard and no feed; an honest debrief at the end.
- Spaced reps: missed ideas resurface on an expanding-interval schedule until they stick.
- Runs entirely on-device; export and import your data as JSON.
