# PASTE THIS into OpenCode (in ~/simplework)

Read `AGENTS.md` and `docs/ROADMAP.md`. Stay in `/Users/clawbot/simplework`. Explain simply. The human is not a professional programmer.

Your job is one thing: **finish and ship the work already on this computer.** Then stop.

This checkout is `main`. Last **pushed** commit is v3 (`09cbae7` — pictured math sitting, Aug 20). The working tree already has **v4** (Size the book + Adult money + Odds + Hours-and-the-rest + English 19–30) as uncommitted changes + untracked files. Production (https://simplework-one.vercel.app) does **not** have v4 yet.

Do **not** invent a new track. Do **not** add trader-math, Greeks, Kelly, SAT filler, a wizard, dwell timers, jot-to-finish, points, or badges. Do **not** merge Board / Desk Ticket / Lab / Sit. Do **not** create `.env.local`. Do **not** fast-forward branch `next` onto `main`.

---

## What to do

1. If anything is listening on **8080**, kill it. Never run `npm run doctor` while `next dev` is using `.next`.

2. Look at `git status`. The v4 files should already be there (`sizeTheBook.ts`, `adultMoney.ts`, `oddsLife.ts`, `lifeMath.ts`, `sampleEnglishMore.ts`, migrations `0038`–`0040`, learn/dashboard Continue, etc.). Finish anything half-done so unsigned guest study works:
   - Continue (`/dashboard`) clean start → `/learn/points-times-value` (Size the book sitting 1), not English
   - `/learn` shows Size the book grouped at the top of Math, then Math from zero, English below
   - Desk is still: Idea → Worked → paper Try → one Check
   - Close screen: **That’s the sitting.** Next · {title} + Done
   - English misses must not steal a math Continue door
   - No `.env.local` required

3. Make it green:

```bash
npm run doctor
NEXT_PUBLIC_SUPABASE_URL= NEXT_PUBLIC_SUPABASE_ANON_KEY= npx playwright test --reporter=line
```

If something fails, **fix that failure**. Do not start new lessons.

4. When doctor + e2e are green, commit on `main` with a clear message (v4 Size the book + free-time tracks). Then **push `main`**. Vercel deploys itself.

5. Confirm https://simplework-one.vercel.app/dashboard returns 200 as a guest. Update `AGENTS.md` CURRENT in one sentence: v4 is on production.

6. Stop. Tell me: what you committed, that doctor passed, and the live URL.

If git push is blocked, stop after the local commit and say so. Do not force-push.
