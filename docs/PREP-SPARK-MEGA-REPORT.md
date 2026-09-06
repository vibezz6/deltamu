# PREP-SPARK-MEGA Report (014)

Tell King: Prep SPARK mega (014) done — WORK http://127.0.0.1:8080; LOOK http://127.0.0.1:8081 leave alone — please run npm run look:fresh when ready; /today Start; paper-first; no XP; no push/no Vercel. /today is now the real front door (200, no 307 flicker); desk paper-week louder (Print try sheet, sealed copy, Notebook/Today close links); Sitting 04 + 09 deepened with keys intact; Review is Prep-misses only; landing Sign-in wall scrubbed; auth landing points at /today; e2e 37/37 + unit 301 + doctor green; LOOK 8081 untouched all run (same PID).

## Waves 1–12 summary

- **W1 cold-open:** /today was a 307 redirect to /dashboard (flicker). Flipped: /today renders the personal home directly (heading Today, prep-display/meta), /dashboard redirects to /today for compat. Landing "Have an account? Sign in" replaced with "Local first — no account needed." /learn title "Learn" → "Sittings"; ComingSoon "Back to lessons" → "Back to sittings", CTA "Continue" → "Open Today". MobileNav /today-active now covers /dashboard alias. Desk Done/Next/Abandon all route /today (was /dashboard). Auth DASHBOARD_PATH now /today (login/signup/callback/onboarding propagate via constant; routes.test updated). e2e updated: /today primary, no redirect assertions.
- **W2 visual leap 2:** spacing rhythm documented 8/12/16/24 in globals.css; prep-display clamps with balance, title 17px/560, body 1.75 + 38rem measure; motion gated behind prefers-reduced-motion (150ms color-only, zero under reduce); global :focus-visible accent outline; dark muted #a8a396→#b3aea0 + hairline #2e2c25→#35322a for contrast; paper-flat no-shadow guard; layout main px-4/sm:px-6 py-8/sm:py-10 for 375px; Track rows min-h-11 taps.
- **W3 desk paper-week:** print CSS inks stem/prose/formula/hint/example/solution, boxes the paper-cue, hides options + chrome (try-sheet prints numbered paper work, not answers); Try cue louder ("Paper first — no answers here"); Print try sheet button (window.print) on Try; sealed Check copy ("Sealed until you work it on paper") + title tooltip (accessible name stays "Check" so e2e/keyboard stable); KaTeX wrap + desk-option max-width + dark correct/wrong overrides; stage section aria-current="step" with label; CloseScreen adds Open Notebook + Back to Today alongside Done/Next/Pin. Verify: lint + unit + PREP_LOOK look-build (no 8080 fight).
- **W4 sittings 01–05 QA vs King:** all sealed keys match (01 D 6,000; 02 D 3/4; 03 C 10/12 with 15/18 trap absent; 04 B 8/100; 05 D 25). Floors hold (3 beats, ≥1 worked, 4 tries, ≤6 options, reflect, ≥3 pitfalls). Weakest 01–05: **Sitting 04** (decimals↔fractions bridge, single worked, thin pitfalls). Deepened: 2nd worked ($3.50 + $0.08 tax as fractions, coins keep places honest) + 4th pitfall (money hundredths $3.5 vs $3.05).
- **W5 sittings 06–10 QA vs King:** all match (06 A 2/3 cup/bowl; 07 D 15; 08 C 11; 09 B ratio definition; 10 C strong close, ritual-aligned). Weakest 06–10: **Sitting 09** (writing Try solutions were placeholders). Deepened: 2nd worked (vague vs precise 5-sentence ratio fix, keeps sealed B). prep.test.ts pitfalls assertions relaxed to ≥3 (04 now has 4). Lint + unit green.
- **W6 Review:** DeviceReview + /review page now filter to Prep misses only (`isPrepMiss`/`prepDueItems`, slug startsWith prep-); legacy catalog misses stay behind Legacy gate, never the Prep queue. Empty ("Nothing due" → Open Today + Track A) and done ("That's the set" → Open Today + Track A) copy already Prep — kept. drillModel.test.ts gains prepDueItems test. review.spec.ts moved to Prep path (Sitting 01 wrong answer "6" → miss → /today → continue-cta /review → desk-stem "value of the digit").
- **W7 Notes:** search already case/whitespace-safe; reflect library 01–10 + prefill + notes-only export `prep-notes-YYYY-MM-DD.json` kept; fixed empty-state CTA /dashboard → /today. Pins quiet with no-dupes kept.
- **W8 local OS:** backup-age reminder + export/import round-trip + corrupt calm error kept (e2e covers); PREP-RUN.md rewritten with hard two-port rules (WORK/LOOK, never-kill-LOOK, fresh footguns, stale-WORK recovery never touches .next-look/:8081, UTC day-key note). `fresh` verified safe (`rimraf .next` + dev 8080 only). eslint.config.mjs gains `.next-look/**` + `test-results/**` ignores (generated LOOK types were failing lint).
- **W9 ritual:** open-the-hour copy adds "Paper, pen, water on the table"; day-key UTC documented in PREP-RUN; Start launches desk Idea, quiet clock per-mount kept; close-the-hour packs + links Jot/Notebook via CloseScreen.
- **W10 a11y/keyboard:** skip link + main landmark kept; aria-current nav (desktop + mobile) + stage; sealed Check keeps accessible name "Check" with title tooltip (e2e exact-match stable); radios/checkboxes correct roles; reduced-motion rechecked (globals + desk); intended SR names: Start ("Start today's sitting"/"Start the sitting"), Check ("Check"), Print ("Print try sheet"), Export ("Export backup"/"Export notes").
- **W11 e2e fortress:** no weakenings, fixed root causes (Check aria-label broke exact-match → title tooltip instead; /dashboard→/today URL updates; landing Sign-in → local-first copy; review legacy→Prep path). Counts: **37/37 full suite green** (prep 12, home 3, viewport 2, landing 5, review 2, rest 13), baseURL 8080, never 8081.
- **W12 doctor + docs:** safe-path doctor (stop 8080 → doctor → restart dev; LOOK 8081 same PID throughout). **Doctor green:** lint clean, **unit 301** (38 files), build 17/17. PREP-RUN final two-port pass done. Checklist 120/120 ticked honestly. No push, no Vercel.

## Cold-open vs 013 (10s, WORK 8080/today, HTTP 200)

Open /today: "Today · start here", **Today** display heading, profile chip, "Sitting 01 — whole numbers, about 8 minutes, all on paper", Start today's sitting CTA, open-the-hour (goal/paper/phone + Start the sitting), Track A map with Done/Next chips, pins/notes. No redirect flash, no catalog wall, no signup wall, no streaks. **Clearly better than the 013 LOOK snapshot** (which 307-bounced /today → /dashboard and headlined "Continue"). Remaining Simplework genetics live only behind Legacy (Settings-gated) and in signed-in account plumbing a local guest never sees.

## Two-port attestation

WORK 8080 stopped once for safe doctor, restarted (new PID), verified `200 /today`. LOOK 8081 never killed/refreshed/pointed-at mid-run (same PID 69588 start→finish); `.next-look` never deleted (only read for lint-ignore fix); e2e baseURL 8080 only. King/vibezz: please run `npm run look:fresh` when ready.

## Sharp edges

- Elapsed ritual clock is per-mount (navigation resets display, state persists day-keyed).
- Offline shell intentionally absent (SW kill-switch wins, avoids CSS-404 footgun).
- Install steps manual (Chromium prompt untestable here).
- Legacy catalog still ships behind the gate (curriculum never deleted per lock 4).
- landing.spec/review.spec/home/prep e2e updated to /today primary — old /dashboard URLs redirect, not 404.

## Eyeball path for vibezz on 8080

1. `npm run dev` → open http://127.0.0.1:8080/today
2. Open the hour: three taps (goal, paper+pen+water, phone away), optional quiet clock
3. Start the sitting → Sitting 01 → copy 4,706 line, work 4 tries on paper
4. Print try sheet (optional) → sealed Check (6 options) → Still shaky/I see it
5. Jot the reflect → Save to notebook → Done (home shows Done + Sitting 02 next)
6. Notebook: search + reflect library + Export notes; Pins: pin the sitting
7. Settings → Data → Export backup (before the week)
8. Ask King/vibezz to refresh LOOK (`npm run look:fresh`) when ready — Patrick leaves 8081 alone.

## Hard locks attestation (1–8 held)

1. Paper-first Idea→Worked→Try→Check only — desk queue unchanged (compileQueue teach/worked/attempt/check); Reflect+pitfalls post-check/Notes, never a 5th rail step.
2. No XP/streaks/live scoreboard/badges — none on Prep primary; ritual/test comments state the absence; Review calm.
3. No git push/remotes/secrets/.env.local sprawl, no Vercel deploy — none added; local files only.
4. Guest/local first, no invented auth/backend, no curriculum deletes — Legacy gated, catalog files intact.
5. Personal home sole front door (/today + personal home primary) — /today renders home, /dashboard redirects, Learn never the main path.
6. No check-ins — autonomous plan→implement→verify→continue all run.
7. LOOK port sacrosanct — 8081 untouched mid-run (attested above).
8. Doctor/build vs live 8080 — PREP_LOOK look-build for mid-run verifies; final doctor via stop-8080→doctor→restart; documented in PREP-RUN.

## Better-than-013 honesty gate

Cold open WORK 8080/today within 10s is a paper-study instrument with zero redirect flicker, louder paper cues, print-safe Try, sealed Check copy, deepened 04 + 09, Prep-only Review, and local-first landing — **clearly better than the 013 LOOK snapshot. PASS.** No FAILED surfaces to list.
