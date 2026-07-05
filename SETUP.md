# Connecting Supabase

Simplework is **plug-in ready**: the app runs without Supabase (the landing page
works, auth surfaces show a calm "connect Supabase" card), and turns on the
moment you supply a project's keys and apply the migrations.

This is a one-time, ~5-minute setup on the **free tier**. No Docker, no Supabase
CLI required — you can paste SQL into the dashboard.

---

## 1. Create a free Supabase project

1. Go to <https://supabase.com/dashboard> and sign in (GitHub works).
2. Click **New project**.
3. Pick an organization, name the project (e.g. `simplework`), and set a
   **database password** (save it in your password manager).
4. Choose a region close to you and the **Free** plan, then **Create new project**.
5. Wait ~1–2 minutes for it to finish provisioning.

## 2. Copy your keys

In the project, open **Project Settings → API** (gear icon, bottom-left):

| Value | Where it goes | Sensitivity |
| --- | --- | --- |
| **Project URL** | `NEXT_PUBLIC_SUPABASE_URL` | Public — safe in the browser |
| **anon public** key | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public — safe in the browser |
| **service_role** key | `SUPABASE_SERVICE_ROLE_KEY` | **Secret — server only, never expose** |

> The `service_role` key bypasses all row-level security. Never prefix it with
> `NEXT_PUBLIC_`, never commit it, never use it in client code. In this project
> it is read only by `src/lib/supabase/service.ts`, which is marked
> `server-only` so a client import is a build error.

## 3. Set them locally

For a fresh fork or separate project, copy the example file and fill in the three values:

```bash
cp .env.example .env.local
```

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...   # anon public key
SUPABASE_SERVICE_ROLE_KEY=eyJhbGci...        # service_role — secret
```

`.env.local` is gitignored. Restart the dev server after editing it:

```bash
npm run dev
```

For the live owner repo, real secrets are injected at process runtime instead of kept in plaintext `.env.local`. Use the repo launcher:

```bash
bash scripts/inject-env.sh npm run dev
bash scripts/inject-env.sh npm run doctor
```

## 4. Apply the database migrations

The schema lives in [`supabase/migrations`](./supabase/migrations):

- `0001_schema.sql` — 17 tables (curriculum + per-user data), indexes, triggers
- `0002_rls.sql` — row-level security (default-deny) + the new-user trigger
- `0003_storage.sql` — private `work-uploads` bucket + per-user object policies
- Later migrations seed and polish the math curriculum, notes, review, and security posture.

Pick **one** of the following.

### Option A — Dashboard SQL editor (no tools)

1. Open **SQL Editor** in the dashboard.
2. For each migration file **in filename order**: open a new query, paste the file's full contents, and click **Run**. Each should report success with no errors.

### Option B — Supabase CLI

If you have the [Supabase CLI](https://supabase.com/docs/guides/cli) installed
and have linked the project (`supabase link --project-ref <ref>`):

```bash
supabase db push
```

### Verify it worked

In **Table Editor** you should see all 17 tables. In
**Authentication → Policies** every table shows RLS **enabled**. In **Storage**
there is a private `work-uploads` bucket.

## 5. Deploy (Vercel)

Add the same three variables under **Project → Settings → Environment Variables**:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (mark it secret; do **not** expose it)

Redeploy so the values take effect.

After deployment, smoke the public app:

```bash
npm run smoke:prod
```

Expected: `/` returns 200 and `/dashboard` redirects to `/login`. For a non-canonical public deployment URL, run:

```bash
SIMPLEWORK_SMOKE_URL=https://YOUR-DEPLOYMENT.vercel.app npm run smoke:prod
```

---

## What "connected" looks like

- `isSupabaseConfigured()` returns `true` (both public vars are set).
- Root middleware refreshes the auth session cookie on each request.
- The sign-in surface stops showing the "connect Supabase" card.

## Security notes

- Only `NEXT_PUBLIC_*` values ever reach the browser bundle.
- `SUPABASE_SERVICE_ROLE_KEY` is server-only and bypasses RLS — guard it.
- Row-level security is **default-deny**: per-user tables are owner-only,
  curriculum tables are read-only to everyone and writable only by the service
  role, and Storage objects are scoped to each user's own `"<user-id>/"` folder.
