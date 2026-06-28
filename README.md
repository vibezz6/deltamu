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
npm run dev        # http://127.0.0.1:8080
```

## Quality gate

```bash
npm run doctor     # lint && test && build
npm run test:e2e   # Playwright end-to-end (Chromium)
```

`npm run doctor` must exit 0 before any commit.

## Tech

Next.js 15 (App Router) + React 19 + TypeScript, Tailwind CSS v4, Zustand for
state, Vitest for unit tests, and Playwright for end-to-end tests. Deployed on
Vercel with Analytics and Speed Insights.

## Roadmap

This branch is the Next.js + design foundation. Supabase, authentication, and the
deep-work lesson player land in later phases. The previous Vite/React-Router
release is preserved on `main` and tag `v1.0.0-vite`.
