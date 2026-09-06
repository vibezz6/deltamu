# PREP-NEW-APP Report (MEGA 013)

Tell King: Prep NEW APP mega (013) done in simplework — product-cut removed remaining SaaS/auth/catalog bones from guest Prep path; /today + Prep-only nav; shell composition + desk v3 instrument; sittings 01–10 deepened for paper week; Review/Notes/ritual/PWA local polish; e2e fortress + doctor green; personal home sole front door; paper-first Idea→Worked→Try→Check; no XP/streaks; no push / no Vercel. Vibezz paper week: open http://127.0.0.1:8080/today → open the hour → Start Sitting 01 on paper.

## Waves 1–12 summary
- W1 product cut: `/today` (redirect to personal home, public route), masthead
  nav Prep-only (Today / Sittings / Review / Notebook), brand → /today,
  returning local users skip landing entirely (redirect to /today when
  profile + progress exist), Start → /today, Review empties → Open Today.
- W2 shell: home sections ordered who → CTA → ritual → map → pins → notes;
  type scale (prep-display/title/body/meta) in globals.css; empty states and
  settings prep-branded; account tucked below Data; stale streak footer cut.
- W3 desk v3: Try shows a dashed paper-cue panel ("Work this on paper. The
  check comes after." — testid paper-cue); print CSS hides chrome and inks
  content; close = Done (home) + Next · sitting.
- W4–W5 sittings: 01 gained a money-diff worked example ($36 place math) —
  desk compiles one teach (beat 0) + worked[0]; floors test pins all 10
  sittings to King keys, 3 beats, 4 tries, ≤6 sealed options, reflect, ≥3
  pitfalls. 06/07/08/09/10 deepened in 012 remain; new floors test guards them.
- W6 review: empty → Open Today / Track A; "That's the set." close → same.
- W7 notes: search (body + tag), reflect-prompt library (all 10, prefill),
  notes-only export `prep-notes-YYYY-MM-DD.json`; edit/delete/pin unchanged.
- W8 local OS: profile.sittingMinutes (45|60, default 60, migration-safe);
  backup-age reminder (never / N days); `npm run fresh` (rimraf .next + dev).
- W9 ritual: Open-the-hour panel — 3 open steps (goal / paper / phone),
  quiet elapsed clock after all three, close-the-hour marks done; day-keyed
  UTC reset; pure helpers unit-tested; Start still launches desk Idea.
- W10 PWA: manifest start_url /today, Prep identity, emerald/paper colors;
  SW stays the kill-switch (offline-cache shell skipped by design — it would
  reintroduce the CSS-404 footgun); install steps in Settings → About.
- W11 e2e: full walks 01 (with reflect jot + Done → map honest), 02, 06; all
  10 Idea smoke; backup round-trip + corrupt-file calm error; measured
  viewport 375/1280; a11y smoke (main landmark, aria-current, radio/check).
  One real bug found by e2e: settings backup-age line SSR/client mismatch
  broke hydration → file input events dead until reload → fixed (state-based).
- W12: doctor green; counts: unit 300, e2e 37/37 (prep 12, viewport 2, rest 23).

## Product cut list (Simplework bones removed from Prep path)
Landing SaaS gate for returning users; /dashboard as only address (now /today
alias + nav); masthead Lessons-first ordering; Review Continue → Today;
Browse/lesson language in empties; streak footer; account above Data;
pricing/marketing tone (never present); analytics already gone (010).

## Honest new-app verdict (cold open, 10 seconds)
Open 127.0.0.1:8080/today: profile chip, Continue→Sitting 01 CTA,
open-the-hour checklist, Track A map with honest chips, pins/notes. No
catalog wall, no signup wall, no streak. Within ten seconds it reads as a
personal paper-study instrument. Remaining Simplework genetics live only
behind Legacy (Settings-gated) and in the account section (signed-out
local user never sees it functionally).

## Hard locks attestation
1) Paper-first 4-step — unchanged; e2e walks enforce. 2) No XP/streaks/
scoreboard — streak footer removed; ritual has no scores. 3) No push/Vercel/
secrets/.env.local — none added; local commits only. 4) Curriculum files —
none deleted; Legacy gated. 5) Personal home sole front door — /today +
/homePersonal; Learn hidden by default. 6) No check-ins — ran autonomous.

## Eyeball path for paper week
1. `npm run dev` → open http://127.0.0.1:8080/today
2. Open the hour: three taps (goal, paper, phone away), optional quiet clock
3. Start the sitting → Sitting 01 → copy the line, work 4,706 on paper
4. Check (sealed, 6 options) → jot the reflect → Done
5. Dashboard shows Done + Sitting 02 next; pin it if it mattered
6. Settings → Data → Export backup (before the week starts)
7. Optional: Settings → About → install Prep to the Dock

## Remaining sharp edges
- Offline shell intentionally absent (SW kill-switch wins).
- Install steps are manual (Chromium install prompt not testable here).
- Note timestamps relative + title-absolute (unchanged).
- Elapsed clock is per-render; survives navigation only while mounted.
