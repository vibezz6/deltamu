# Simplework — OpenCode improve plan

> Draft for you to review. Do not implement until you say go.
> Written 2026-09-05. Grok Bot’s journal app is a different project — leave it alone.

**Repo:** `/Users/clawbot/simplework` on `main`  
**Live:** https://simplework-one.vercel.app  
**Local:** `npm run dev` → http://127.0.0.1:8080

---

## Where we actually left it

| | |
|---|---|
| Last **pushed** commit | Aug 20, 2026 — `feat(v3): teach math as a pictured sitting` |
| What’s on **this Mac** | **v4 Size the book + free-time school** — sitting in the working tree, **not committed, not on Vercel** |
| Tests | **266/266 pass** on that uncommitted tree |
| Dev server | Off (`:8080` not listening) |
| Supabase on this clone | Off on purpose (no `.env.local`). Guest study is the product. |

v4 on disk already has:

- **Size the book** — 20 sittings (points × value → NES 2.5×). Continue clean-start is `points-times-value`.
- **Adult money** (10), **Odds** (8), **Hours-and-the-rest** (8)
- **English 19–30** — present continuous, object pronouns, want/need, can/cannot, because, there is, let’s, days/time, going to, like, please/thanks, in/on/at
- Same desk: idea → worked → paper try → one check

The roadmap’s “NOW: more English” is **already written locally**. It just never shipped.

Production is still **v3**. This computer is **v4 uncommitted**. That is the whole “up to date” problem.

---

## What the app already is (keep)

Paper-first math desk. One problem. Work it on paper. Check. Next.

- Continue home (`/dashboard`) — one door
- Lessons (`/learn`) — Math from zero + Size the book group + English below
- Review (`/review`) — misses only, 1→3→7→16
- Guest first. Sign-in optional.
- No points, badges, dwell timers, 6-step wizard, jot-to-finish
- School and Desk Ticket stay two apps

---

## How to add value (the bet)

Do **not** add a fifth track. The value is:

1. **The work on this Mac actually goes live.** Right now you built v4 and only you can see it.
2. **One sitting feels finished.** Continue → paper → check → close → review, no dead clicks.
3. **Then one thin content slice** on math-from-zero (word problems / error analysis), not more trader formulas.

Impressive-but-busier is a regression.

---

## Three ways to spend OpenCode (pick one after you read this)

| | What | Trade-off |
|---|---|---|
| **A — Land v4 (recommended first)** | Doctor + e2e + commit + push the uncommitted tree. Vercel deploys itself. | No new features. Makes production match the Mac. |
| **B — Polish the desk** | Walk Continue → Size the book sitting 1 → Review. Fix real bugs only (next button, copy, bilingual air). | Better product, still no new lessons. |
| **C — New lessons now** | Multi-step word problems + error-analysis sitting on the existing math path. | More value only **after** A. Doing C first leaves v4 stuck on this computer again. |

**Recommended order:** A, then B if a bug shows up in the walk, then C.

Do not grow Greeks / Kelly / 0DTE / SAT filler. Do not merge Board or Desk Ticket.

---

## OpenCode slices (after you approve)

### Slice 0 — Land v4 (foundation)

**Do this first. Stop after it.**

1. In `/Users/clawbot/simplework`, no `next dev` on `:8080`.
2. `npm run doctor` (lint + 266 tests + build). Must exit 0.
3. Emptied-env e2e:

```bash
NEXT_PUBLIC_SUPABASE_URL= NEXT_PUBLIC_SUPABASE_ANON_KEY= npx playwright test --reporter=line
```

4. Commit the v4 tree (Size the book, Adult money, Odds, Hours, English 19–30, migrations 0038–0040, learn/dashboard Continue). Do not add `.env.local`.
5. Push `main`. Check https://simplework-one.vercel.app/dashboard returns 200 as a guest.
6. One sentence in `AGENTS.md` CURRENT: v4 is on production.

If doctor fails, **fix the failure**. Do not start new lessons.

### Slice 1 — One honest walk (only if Slice 0 is live)

Open `/dashboard` unsigned.

- Continue should open **Size the book** sitting 1 (`/learn/points-times-value`), not English.
- Four desk steps: Idea → Worked → Try → Check.
- Miss → Still shaky / I see it. Close = **That’s the sitting.** Next sitting title + Done.
- Review only shows misses. English misses must not steal a math Continue door.

Fix only what the walk breaks. Prefer delete over add.

### Slice 2 — Math-from-zero value (only if you ask)

Two new sittings, same desk, not a new subject:

1. **Multi-step word problem** — one story, two numbers, one paper attempt, one seductive wrong MC.
2. **Error analysis** — show a wrong worked solution, you find the mistake on paper, then check.

Author like Size the book (`sitting.ts` / `mathSitting`). Then `npm run catalog:extract`. Update `topics.ts` tests. No SkillMap. No Plan page.

### Out (never)

- Wizard, dwell, jot-to-finish, gamification
- Paid AI in the student loop
- Copying `.env.local` into this clone
- Fast-forward branch `next` onto `main`
- Merging Board / Desk / Lab / Sit
- Flatten notes unless someone actually uses `/notes`

---

## How you open it

```bash
cd ~/simplework
npm run dev
```

Browser: **http://127.0.0.1:8080**  
Continue: **http://127.0.0.1:8080/dashboard**  
Lessons: **http://127.0.0.1:8080/learn**

OpenCode (when you want it to work):

```bash
cd ~/simplework
opencode .
```

Or from guest: do **not** use `opencode-guest` for this — that folder is `~/ai-guest` (Board). Simplework is this repo.

---

## What I need from you

1. Is **Slice 0 (land v4)** the first OpenCode job? (Recommended: yes.)
2. After that, walk it yourself or send OpenCode on Slice 1?
3. Slice 2 only if you still want more lessons after v4 is live.
