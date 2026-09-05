# Eyeball 005 — 5-click tour

Run: `cd projects/simplework && npm run dev` → http://127.0.0.1:8080

1. `/` — landing: same 3xl hero as dashboard/learn, Start → /dashboard.
2. `/dashboard` — Continue card → first sitting, one click to lesson.
3. `/learn` — sticky index on top (Size the book / Adult money / Odds / Hours / Math / English), jump to each.
4. `/learn/points-times-value` — desk reads roomier: Idea → Worked → Try → Check, close is “That’s the sitting.”
5. `/review` empty → Continue + Lessons buttons; `/settings` → anchor nav Appearance/Account/Data/About.

## What changed this loop (001–004) in plain English
Headers on landing, dashboard, and learn now match. Desk type is bigger with more air. Mobile menu has a clear active pill and bigger tap areas. Review empty and coming-soon pages point you onward instead of dead-ending. Learn has a sticky section index. Buttons and cards each have one job. Settings splits into anchored sections. No curriculum, queue, or scoring changes.

## Sharp edges left
- Learn is still long; index helps but sections don’t collapse.
- Dark mode tokens look fine but have no automated visual test.
- Notes remain attic (URL only); new readers may wonder where they went.
