# Simplework — living roadmap

> The only current plan. If this file and `AGENTS.md` or `docs/PLAN.md` disagree, this file wins.  
> Last updated: 2026-08-18.

## What the two clouds actually are

| Thing | Job | Status |
|---|---|---|
| **Vercel** | Hosts the Next.js app. Every push to `main` deploys https://simplework-one.vercel.app | Working. |
| **Supabase** | Optional **account cloud**: login, 42-lesson catalog, cross-device progress, SRS rows | Working on Vercel. **Not** what makes the site exist. |
| **This computer** | `:8080` has **no** `.env.local`, so Supabase is already off. Four bundled lessons + this-device cookie/localStorage. | Working. Intentionally local-first. |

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

**Offline catalog.** Replay migrations on throwaway Postgres (same path as `scripts/verify-migrations.mjs`), emit `src/features/stem/catalog.generated.ts`. Four hand-authored samples still win on their slugs. Other published lessons become playable with no env. Continue/learn chips use this full playable list.

Acceptance: unsigned `/learn` lists the seeded catalog; opening `factors-multiples` (or any authored slug) plays the desk; `npm run doctor` + emptied-env e2e still green.

---

## Next (ordered)

1. **This-device SRS.** On finish, persist missed checks (prompt + choices + explain + due) in localStorage/cookie. Unsigned `/review` is a real desk drill using `nextSchedule`. No more fake preview quiz.
2. **Thin the desk.** Compile 1 idea + 1 worked + tries + checks. Drop the static “repair” pair and extra teach/worked slides. First paper attempt comes sooner. Update `walkDesk` e2e with the lesson, not a hardcoded 13-step ribbon.
3. **Cut leftover IA.** Remove Plan and Calibration from the student path (nav, settings “check your feel”, dashboard footer dup). `/learn` title is “Lessons,” not “Pick a track.” Review is due problems only (no notes snapshot).
4. **Honest close screen.** Heading is not “Session saved” until persist ran. Drop the percent scoreboard. Understanding verdict on the miss itself, not a second quiz at the end.

## Later

- Apply `0029_progress_cursor.sql` on live Supabase **only if** we care about signed-in item-resume across browsers. Ask first.
- New lessons (multi-step word problems, error-analysis). Same Claude shape, then re-run the catalog extract.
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
