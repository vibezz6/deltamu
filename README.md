# Simplework

A paper-first math desk. Simplework strips studying down to one thing: one
problem on screen, worked on paper, then a check — no live scoreboard, no feed.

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
npm run dev        # http://127.0.0.1:8080
```

## Quality gate

```bash
npm run doctor     # lint && test && build
npm run test:e2e   # Playwright end-to-end (Chromium)
```

`npm run doctor` must exit 0 before any commit.

## Tech

Next.js 15 (App Router) + React 19 + TypeScript, Tailwind CSS v4, Supabase
(Postgres + auth + storage) for the optional account cloud, Vitest for unit
tests, and Playwright for end-to-end tests. Deployed on Vercel. Guest study
works with no account.

## How a lesson teaches

Continue (or Lessons) opens one sitting — four desk steps:

1. **Idea** — one teach beat (and a visual when it helps).
2. **Worked** — one worked example, then you try the same move on paper.
3. **Try** — one paper attempt. A miss can insert one repair.
4. **Check** — one multiple-choice check. Immediate feedback. A miss asks
   Still shaky / I see it.

Close is **That’s the sitting.** Misses go on this-device Review (expanding
1→3→7→16). Sign in only if you want the same progress on another browser. No
gamification — no points, badges, or streak-as-currency.

## Status

Production at https://simplework-one.vercel.app. Guest study is first-class
(Continue → Lessons → Review). The curriculum spans seven topics — number sense
through introductory algebra, geometry, and statistics. The earlier
Vite/React-Router release is preserved at tag `v1.0.0-vite`.
