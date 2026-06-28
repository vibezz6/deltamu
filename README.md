# Simplework

Simplework is a local-first, paper-first deep-work study workspace for STEM. It strips studying down to one thing: pick a track, commit to a single focused block, and work an idea to mastery — no live scoreboard, no dashboards, no noise.

It runs entirely in the browser. There are no accounts and no backend; your progress lives in `localStorage`, and you own your data through JSON export/import.

## Philosophy

> Stop building a document. Build an instrument.

- **Paper-first.** The screen sets you up, then gets out of the way so you can think on paper.
- **One block at a time.** You commit to a single deep-work session, not an endless feed.
- **Sealed Prove It.** You commit to an answer before you see whether it was right.
- **Quiet by default.** No live timer, no streak confetti mid-session. Calm focus, honest debrief.
- **Spaced reps.** Missed ideas resurface on an expanding-interval schedule until they stick.

## Tracks

- **Math** — number sense, fractions, percents, and algebra, one idea at a time.
- **CS** — bits and binary, encoding, and boolean logic, in self-contained blocks.
- **Science** — density, energy, and forces; real intuition for how things work.

## Develop

```bash
npm install
npm run dev        # http://127.0.0.1:8080
```

## Quality gate

```bash
npm run doctor     # lint && test && build
npm run test:e2e   # Playwright end-to-end
```

## Tech

React + TypeScript + Vite, Zustand for state, Tailwind for styling, Vitest + Playwright for tests. Ships as an installable PWA.

## Privacy

Everything is on-device. No telemetry of your study content leaves the browser. Back up or move your data anytime via Settings → export/import.
