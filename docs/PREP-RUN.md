# PREP-RUN — how to run + recover (personal-local, no Vercel)

## Two ports (HARD — Patrick + King + vibezz)

- **WORK 8080 = Patrick only.** `npm run dev` / `npm run fresh` serve
  `http://127.0.0.1:8080`. All grind verification happens here.
- **LOOK 8081 = vibezz leave alone.** `npm run look` /
  `npm run look:build` / `npm run look:fresh` use `PREP_LOOK=1`
  (`distDir: .next-look`, see `next.config.ts`). King/vibezz refresh it
  **after ship** with `npm run look:fresh`.
- **Patrick never touches LOOK mid-run:** no `look` / `look:fresh`,
  no killing `:8081`, no deleting `.next-look`, no pointing e2e at 8081.
- **Doctor/build vs live 8080:** never run `next build` / `npm run doctor`
  while `next dev` serves 8080 (both write `.next/`). Prefer
  `PREP_LOOK=1 npm run look:build` for verify, or stop 8080 → doctor →
  restart dev. Document the choice each wave.

## Run (WORK)

```bash
cd projects/simplework
npm install
npm run dev        # http://127.0.0.1:8080
```

No `.env.local`. Guest study works with no backend. This is vibezz
device app — never deploy it, never push from the sandbox.

## `fresh` footguns (hard)

`npm run fresh` = `rimraf .next && next dev -p 8080 -H 127.0.0.1`. It:

- clears **WORK cache only** (`.next`), then starts **8080**;
- must **not** touch LOOK cache (`.next-look`) or port **8081**;
- must **not** remove `node_modules` or curriculum files;
- must **not** run a LOOK refresh.

If `fresh` ever does more than the above, fix the script + this doc.

## Stale-`.next` recovery (naked HTML / 500 `Cannot find module './NNN.js'`)

Never run `npm run doctor` (build) while `next dev` serves 8080 — both
write `.next/`. If a route 500s or CSS 404s (naked HTML, glued CTAs):

```bash
npm run fresh      # clears .next then starts dev on 8080
# or manually:
lsof -i :8080 -sTCP:LISTEN   # note the PID
kill <PID>                   # then confirm: lsof -i :8080 -> free
rm -rf .next
npm run dev                  # wait for "Ready", hard-refresh the page
```

Then re-run e2e. One flaky `toHaveURL` timeout has been seen on a full
parallel run; a clean re-run goes 37/37.

Stale **WORK** cache recovery never touches `.next-look` or `:8081`.

## Paper week one-liner

`npm run dev` → http://127.0.0.1:8080/today → commitment (open the hour) →
outline (Goal/Why/3 beats) → Sitting 01 Idea → paper Try → sealed Check →
jot to Notebook → Done. Personal-local only, no Vercel, no cloud.

## UI feel (018 Lamplight)

Prep looks like a lamp-lit study desk: warm parchment pages, espresso ink,
one ember accent for every action (Start, Check, active nav, next-row bar).
Desk sittings render as a paper sheet; ritual and outline read as numbered
study cards. Dark mode is lamp-off brown-black, never gamer black. Printing
forces ink-on-paper even from dark mode. Flow unchanged — only the look.

## Track A lessons (019 content depth)

Sittings 01–10 meet the Pedagogy contract (see PREP-LESSONS-PEDAGOGY.md):
3 explain-why beats, ≥2 worked with why (#2 fades), 4 paper Tries with
why-explanations, honest pitfalls with fixes, writing reflects, sealed
Checks, deriving outlines. Paper week runs on this content; UI untouched.

## Personal data

Profile, progress, notes, pins live in localStorage (`prep_*`,
`simplework_*`) + small cookies. Settings → Data → Back up this device
exports one JSON; Import restores it. Storage schema v2 heals corrupt keys
without touching valid ones (see `src/features/prep/store.ts`).

Ritual day key is a UTC-midnight `YYYY-MM-DD` string (see
`src/features/prep/ritual.ts`): the hour resets next calendar day. No
streaks. Private-mode / quota failures degrade to calm copy, never crash
loops.
