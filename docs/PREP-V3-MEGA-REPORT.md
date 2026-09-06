# PREP-V3-MEGA Report — 120 tasks (016 + 017 resume)

> **Tell King:** Patrick/Spark resumed Prep v3 after the ~Sep 6 00:00 ET internet cut (Waves 1–3 already done; resumed at task 31). Work only on WORK http://127.0.0.1:8080; leave LOOK http://127.0.0.1:8081 alone — King refreshes with look:fresh after ship. Prep v3 is ready only if /today clearly leads commitment then Goal/Why/three-beat outline then Sitting Idea, then paper Try then sealed Check then optional reflect/Notes, with stronger 01-10 lessons and honest paper-week ritual. Doctor green (lint + 312 unit + build), e2e 25/25 on WORK 8080 with Supabase env emptied, no pre-existing failures. Local commits only: 014 was 3a27273; v3 commit listed below. No push, no Vercel, no secrets, no auth requirement, no curriculum deletion. Tomorrow paper rehearsal passed via cold-open + S01/S04/S09 full walks on 8080; residual friction: print sheet verified via print-media emulation only (no real-printer pass), RSC payload ships lesson JSON (sealed at UI/DOM/print layer — see risks).

## Verdict: PASS (not FAILED)

v3 is clearly better than the 014 baseline specifically at: target clarity (commitment names the sitting), orientation (outline before Idea), paper work (print sheet + honest cue), learning honesty (sealed Check, reversible commitment, pitfalls post-check, Notes with sitting titles). No visual-polish-only counting.

## Wave summary

- Wave 1–3 (1–30): DONE pre-cut, left untouched.
- Wave 4 (31–40): outline.ts + openSitting.ts + SittingOutline.tsx verified against 31–35; added SittingOutline.test.tsx (Goal/Why/3 beats, proceed, no-leak); PrepOpenFlow wires outline before Idea (resume collapses to details); lint + 52 targeted tests + PREP_LOOK=1 look:build green.
- Wave 5 (41–50): content audit 01–05 — all PASS, King keys D/D/C/B/D pinned, no filler, worked why>20, pitfalls 3+.
- Wave 6 (51–60): content audit 06–10 — all PASS, King keys A/D/C/B/C pinned; S09 Try explanations deepened this run (jobs-first/paper-first Done criteria).
- Wave 7 (61–70): Teach→paper→Note — fixed pitfalls post-check render (CloseScreen "Watch for next time") and Notes sitting titles (PREP_TRACK_A lookup, schema unchanged); visuals/alt/copyable-Worked/cue/misses all PASS.
- Wave 8 (71–80): added print-only PrepPrintSheet (title/Goal/Worked/numbered Try/blank room, no answers); day sheet SKIPPED with reason (no second curriculum); PREP-RUN one-liner now names commitment→outline→Note.
- Wave 9 (81–90): reload resumes pre-desk without completing; per-stage sealed resume; keyboard e2e added (commitment + outline-proceed focus/Enter); viewport covers outline+desk at 375/1280; dark/reduced-motion PASS; labels honest.
- Wave 10 (91–100): Track B SKIPPED (would dilute Track A; time used on S09 + print sheet); registry intact; Legacy gated; guest-local verified with env unset.
- Wave 11 (101–110): added cold-open, S04, S09, resume-reload, print/no-leak, keyboard tests; extended viewport with outline; suite 25/25 unweakened.
- Wave 12 (111–120): this report; see below.

## Outline / open-sitting flow

/today map → commitment (RitualPanel, data-testid=commitment, target label, Start opens sitting not a clock) → outline (SittingOutline, Goal/Why/3 beats, proceed → #desk) → Idea → Worked → Try → sealed Check → reflect/Notes → Done. Leaving at any point writes nothing; resume collapses outline into a details element and keeps desk cursor. Desk queue kinds remain exactly teach/worked/attempt/check — outline never enters compileQueue.

## Sitting depth map (King keys)

01 6,000 · 02 3/4 · 03 10/12 (intentional King-doc fix: doc lists 15/18 which also equals 5/6 — code uses 15/16) · 04 8/100 · 05 25 · 06 2/3 cup/bowl · 07 15 · 08 11 · 09 ratio-compares sentence · 10 check-after-paper sentence. All: 3 beats, ≥1 worked with why, 4 tries, ≤6 unique choices, reflect + ≥3 pitfalls.

## Paper-week path

npm run dev → /today → commitment → outline → S01 Idea → paper Try → sealed Check → jot → Done. Print sheet available per sitting (print media). Backup: Settings → Data → Export (local JSON, no auth).

## Tests

- lint: clean.
- unit: 312/312 (41 files), incl. new SittingOutline.test.tsx + outline/openSitting/curriculum validators.
- e2e (WORK 8080, env emptied): 25/25 — prep (19 incl. cold-open, S01/S02/S04/S06/S09 walks, resume, print, keyboard, a11y, backup, notebook), home, review, viewport (375 + 1280).
- build: npm run doctor green (dev stopped first); PREP_LOOK=1 look:build green mid-run.

## Dual-port attestation

All work on 8080. 8081 never touched; .next-look intact; next.config.ts.bak uncommitted; no look:fresh; e2e baseURL is WORK only. No remote added (git remote -v empty), no push.

## Residual risks

1. RSC payload ships full lesson JSON to the client (Next.js SSR); answers are sealed at UI/DOM/print layers and covered by no-leak tests, but a determined inspector could read payload — same as pre-v3, unchanged.
2. Print sheet verified via print-media emulation, not a real printer.
3. "streak" string appears only in SRS scheduling internals (review intervals) and "no streaks" copy — no gamification UI.
4. "Size the book" appears only in the Legacy-gated catalog section (hidden by default, covered by e2e).
5. Sitting 03 King doc still lists 15/18 (double-key); code intentionally uses 15/16 — King doc needs a one-line fix.
