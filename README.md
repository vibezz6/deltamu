# Simplework

A paper-first deep-work math study workspace. Simplework strips studying down to
one thing: pick a track, commit to a single focused block, and work an idea to
mastery — no live scoreboard, no dashboards, no noise.

## Philosophy

> Stop building a document. Build an instrument.

- **Paper-first.** The screen sets you up, then gets out of the way so you can think on paper.
- **One block at a time.** You commit to a single deep-work session, not an endless feed.
- **Quiet by default.** No live timer, no streak confetti mid-session. Calm focus, honest debrief.
- **Math only.** A single subject, studied deeply.

## Design — Ink & Paper

A calm "serious instrument" aesthetic: a warm paper canvas, ink-dark text, a deep
indigo accent, hairline rules over shadows, small radii, and generous whitespace.
Inter for the UI; JetBrains Mono for numbers and metadata. Light and dark themes
follow the OS, with a manual `.dark` override.

## Develop

```bash
npm install
bash scripts/inject-env.sh npm run dev   # http://127.0.0.1:8080, owner repo
npm run dev                              # fresh forks with their own .env.local
```

Do not run `next build` / `npm run doctor` while `next dev` is running on port 8080; both write `.next/`.

## Quality gate

```bash
bash scripts/inject-env.sh npm run doctor   # lint && test && build
npm run db:verify                           # migrations + RLS on throwaway Postgres
npm run test:e2e:bundled                    # core bundled lesson e2e with Supabase env cleared
npm run smoke:prod                          # / is 200; /dashboard redirects to /login
```

`npm run doctor` must exit 0 before any commit. Before a release, run:

```bash
bash scripts/inject-env.sh npm run release:verify
```

`release:verify` runs the app gate, migration verifier, bundled e2e, and the production smoke check. Use `SIMPLEWORK_SMOKE_URL=https://... npm run smoke:prod` to smoke a different deployment URL.

## Tech

Next.js 15 (App Router) + React 19 + TypeScript, Tailwind CSS v4, Zustand for
state, Supabase (Postgres + auth + storage) for the backend, Vitest for unit
tests, and Playwright for end-to-end tests. Deployed on Vercel with Analytics
and Speed Insights.

## How a lesson teaches

Click a lesson and it teaches you, one idea at a time — then makes you prove it
and remembers what you missed:

1. **Learn** — the idea is taught in short progressive *beats* (an idea + a worked
   micro-example + a takeaway), revealed one at a time. Where a picture helps, an
   inline visual comes with it: a number line, fraction bar, percent grid, labeled
   rectangle, or angle. You restate the idea in a sentence before moving on.
2. **Quick Check** — commit how sure you are, then answer.
3. **Guided → You-try → Reps** — worked examples, then your turn, one task at a
   time. You work on paper and self-report; Reps re-drills the items you just missed.
4. **Prove-it** — a sealed check (answers lock; results are revealed together).
5. **Lock-in** — a calm finish: a "key ideas" recap, a reflection, and — only when
   you missed something — a note to your future self.

Misses become **spaced-repetition Review** items (an expanding 1→3→7→16-day
ladder) that resurface on your dashboard and plan until they're mastered. No
gamification — no points, streaks, or live scoreboard.

## Status

Production. The Next.js app on `main` is live, backed by Supabase (auth, the
shared math curriculum, per-user progress, spaced-repetition review, and private
notes). The curriculum spans seven topics — from number sense through introductory
algebra, geometry, and statistics — each lesson taught in beats and sealed with a
Prove-it check. The earlier Vite/React-Router release is preserved at tag `v1.0.0-vite`.
