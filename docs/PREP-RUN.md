# PREP-RUN — how to run + recover

## Run

```bash
cd projects/simplework
npm install
npm run dev        # http://127.0.0.1:8080
```

No `.env.local`. Guest study works with no backend.

## Verify

```bash
npm run doctor
NEXT_PUBLIC_SUPABASE_URL= NEXT_PUBLIC_SUPABASE_ANON_KEY= npx playwright test --reporter=line
```

## Stale-`.next` recovery (naked HTML / 500 `Cannot find module './NNN.js'`)

Never run `npm run doctor` (build) while `next dev` serves 8080 — both
write `.next/`. If a route 500s or CSS 404s (naked HTML, glued CTAs):

```bash
lsof -i :8080 -sTCP:LISTEN   # note the PID
kill <PID>                   # then confirm: lsof -i :8080 -> free
rm -rf .next
npm run dev                  # wait for "Ready", hard-refresh the page
```

Then re-run e2e. One flaky `toHaveURL` timeout has been seen on a full
parallel run; a clean re-run goes 28/28.
