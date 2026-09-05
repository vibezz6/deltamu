# Simplework — living roadmap

> The only current plan. If this file and `AGENTS.md` or `docs/PLAN.md` disagree, this file wins.  
> Last updated: 2026-09-01.

## What the two clouds actually are

| Thing | Job | Status |
|---|---|---|
| **Vercel** | Hosts the Next.js app. Every push to `main` deploys https://simplework-one.vercel.app | Working. |
| **Supabase** | Optional **account cloud**: login, 42-lesson catalog, cross-device progress, SRS rows | Working on Vercel. **Not** what makes the site exist. |
| **This computer** | `:8080` has **no** `.env.local`, so Supabase is already off. Seeded catalog + this-device progress and review. | Working. Intentionally local-first. |

“We need Supabase” was shorthand for: **the other ~38 lessons live as Postgres rows**, and the canonical clone has no env, so unsigned `:8080` cannot fetch them. It was **not** “Vercel is broken.” Shipping to Vercel already happens on every `main` push.

**Do not** copy `.env.local` into this clone. **Do not** rip Supabase out of production. Two save targets, one UI:

- **No account** → catalog + progress + review live on this device.
- **Signed in** → same UI, writes also go to the account (cross-device).

## Product bet (every slice defers to this)

**World-class at time-to-honest-attempt.** One problem on screen. Work it on paper. Check. See why. Next.

Not world-class at: accounts, skill maps, placement quizzes, debriefs, streaks, or finishing a 13-item slideshow.

Learning science we already match, and will not abandon:

- Worked example, then you try (cognitive load / worked-example effect).
- Retrieve on paper **before** the check (retrieval practice).
- Immediate feedback, then a short “why.”
- Only **misses** go on a spaced schedule (expanding 1–3–7–16). No points.

## Locked defaults

1. Paper + multiple choice. No typed CAS, no paid AI in the student loop.
2. `/dashboard` is Continue. No second home.
3. Immediate check. No sealed quiz, no dwell timer, no jot-to-finish.
4. Ignore branch `next` and Learn v2.
5. This-device first; account second.
6. Prefer delete over add. Impressive-but-busier is a regression.
7. `npm run doctor` + emptied-env e2e before push. Never doctor while `:8080` holds `.next`.

## How we work (the system)

1. Open this file. Do **only** the item in **NOW**.
2. Ship it on `main` (doctor + e2e, then push). Vercel deploys itself.
3. Move that item into **Shipped**. Promote the top of **Next** into **NOW**.
4. One sentence in `AGENTS.md` under CURRENT if the running truth changed.
5. If a new idea is not in Next/Later, it waits. Do not grow the desk.

A session that does not move NOW is a wasted session.

---

## NOW

**More English when asked.** Present continuous (I am eating), object pronouns (me/him), or want/need — next contrastive holes. Same desk. Then `npm run catalog:extract`.

v4 Size the book is shipped (see Shipped). Do not grow a trader-math subject or merge Desk Ticket.

---

## Later

- Apply `0029_progress_cursor.sql` on live Supabase **only if** we care about signed-in item-resume across browsers. Ask first.
- Flatten notes (kill subnotes). Only if someone actually uses notes.
- Secret rotation + leaked-password protection before any public launch.
- Next 16 (`chore/next-16`) after a signed-in smoke. Dependabot majors stay noise.

## Out

- Rebuild the 6-stage wizard, dwell timers, confidence gates, jot-to-finish.
- Gamification (points, badges, streak-as-currency, “jump ahead”).
- Paid model in the lesson loop.
- Mobile/a11y pass unless asked.
- Merging `next` onto `main`.
- Copying production secrets into this clone.
- Merging Desk Ticket (`ai-guest/projects/desk`) into Simplework. School and calculator stay two apps.
- Greeks, Kelly, VaR, 0DTE, options, SAT geometry filler, a “trader-math” skill map.

## Shipped (v4)

- **Size the book.** Twenty unsigned sittings through NES 2.5×, no clamp, fill prices, actual 2R $52, overnight no, tick value, three losses, 1-win-2-loss. `/learn` also ships Adult money, Odds, Hours-and-the-rest, and English 19–30 (I am eating → in/on/at). ~6 hours of paper sittings. Migration 0040.
- Injected into percents + data-statistics (migration 0038). `/learn` Math opens with a Size the book group above the long list. English stays below.
- Unsigned Continue → `points-times-value`. Clean start is Math / Size the book, not English. Due review stays in-subject.
- Same desk: idea (formula to copy) → worked nano ticket → paper try → one MC with the seductive wrong answer. R bar and stacked dollars only where NumberLine/PercentGrid cannot tell the truth.
- `percents-ratios` and `percent-change` item 0 use $30 of $4000 as the whole.

## Shipped (v3, recent)

- Problem Desk replaces the wizard.
- Continue home.
- Desk cursor (localStorage; server column unapplied).
- Review chrome matches the desk (signed-in SRS only).
- TeX on the desk.
- Next lesson on close + this-device Continue cookie.
- Dead jot removed.
- Fourth bundled lesson: number-line-negatives.
- Guest study: `/dashboard` `/learn` `/review` public; landing **Start** → Continue; honest zero preview stats.
- Offline catalog: replay migrations → `catalog.generated.ts`; four sample slugs still win; unsigned `/learn` + Continue play the full seeded list.
- This-device SRS: missed checks persist locally; unsigned `/review` is a real `nextSchedule` drill.
- Thin desk: one idea + one worked + tries + checks. First paper attempt is step 3.
- Student path has no Plan or Calibration. `/learn` is Lessons. `/review` is the drill only.
- Honest close: “That’s the sitting.” No percent. Miss verdict is on the check.
- One try, one check per sitting. Integers is 4 desk steps.
- Continue prefers due review as the one accent door.
- Notes attic: nav is Lessons · Review. `/notes` stays gated for people who know the URL.
- Leftover rooms cut: `/plan` and `/calibration` deleted; SkillMap, work-upload gallery, and the unsigned notes demo editor are gone. Unsigned `/notes` is a door, not a fake editor.
- English from zero: five topics, 12 sittings. After I am: you are, a/the, adjective-before-noun, this/that — the contrastive holes for Spanish speakers. Same desk. Continue stays in-subject.
- English desk space: stacked EN (ink) then ES (muted) rooms, sentence type, air between blocks. Not the math formula chrome. `/learn` English list is one title per card, not a mashed bilingual line.
- English sittings 13–15: numbers 1–10 (three ≠ tree), he/she is, do-support. Topics 6–8. Same bilingual desk.
- English sittings 16–18: we/they are, have/has (age is I am, not I have), was/were. Topics 9–11.
- Math desk teaches: pictured idea (lift the visual onto beat 0), worked example in view, then paper, then one check. Not a hidden second problem.
- Math path is prerequisite order (0037), not authoring date. Number line before abs value; fractions meaning before operations; like-terms before solving.
- `/learn` Math is a first-class course (Math from zero), not a muted footer under English.
