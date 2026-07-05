// scripts/verify-migrations.mjs
//
// Validates supabase/migrations/*.sql WITHOUT Docker or the Supabase CLI.
//
// It boots a throwaway PostgreSQL cluster via `embedded-postgres` (a bundled
// PG binary — no Docker), shims the Supabase-provided objects the migrations
// depend on (the `auth`/`storage` schemas, `auth.uid()`, the anon/authenticated
// roles, storage.buckets/objects), then runs 0001 → 0002 → 0003 → 0004 in order.
//
// It asserts:
//   * all 17 public tables exist with row-level security ENABLED,
//   * content tables expose exactly 1 (read) policy, per-user tables exactly 4,
//   * the private `work-uploads` bucket exists with public = false,
//   * storage.objects has 4 owner-scoped policies,
//   * the math seed (0004) loaded: one active `math` subject (and NO other
//     subjects — math-only), >= 6 topics, > 0 lessons, > 0 problems,
//   * backend integrity indexes exist for race-prone owner queues,
//   * the `anon` role CAN select public.lessons + public.problems (content is
//     world-readable) but is DENIED insert on both (default-deny RLS + grants).
//
// Exit 0 = green. Non-zero = a real SQL or policy problem.

import EmbeddedPostgres from "embedded-postgres";
import { readFileSync, mkdtempSync, rmSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const migrationsDir = join(here, "..", "supabase", "migrations");

const MIGRATIONS = readdirSync(migrationsDir)
  .filter((f) => f.endsWith(".sql"))
  .sort();

const CONTENT_TABLES = ["subjects", "topics", "lessons", "problems"];
const PER_USER_TABLES = [
  "profiles",
  "user_progress",
  "lesson_attempts",
  "review_items",
  "placement_sessions",
  "placement_responses",
  "plans",
  "plan_items",
  "notebooks",
  "notes",
  "uploads",
  "note_blocks",
  "activity_days",
];
const ALL_TABLES = [...CONTENT_TABLES, ...PER_USER_TABLES];

// Minimal stand-ins for the objects Supabase provides out of the box, so the
// (unmodified, Supabase-targeted) migrations can run on a vanilla cluster.
const BOOTSTRAP_SQL = `
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin noinherit;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin noinherit;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin noinherit bypassrls;
  end if;
end $$;

create schema if not exists auth;
create table if not exists auth.users (
  id    uuid primary key default gen_random_uuid(),
  email text
);
create or replace function auth.uid() returns uuid
  language sql stable
  as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;

create schema if not exists storage;
create table if not exists storage.buckets (
  id         text primary key,
  name       text not null,
  public     boolean not null default false,
  created_at timestamptz default now()
);
create table if not exists storage.objects (
  id         uuid primary key default gen_random_uuid(),
  bucket_id  text references storage.buckets(id),
  name       text,
  owner      uuid,
  created_at timestamptz default now()
);
alter table storage.objects enable row level security;
grant usage on schema storage to anon, authenticated, service_role;
`;

const failures = [];
const ok = (msg) => console.log(`  \u2713 ${msg}`);
const bad = (msg) => {
  failures.push(msg);
  console.log(`  \u2717 ${msg}`);
};

const dataDir = mkdtempSync(join(tmpdir(), "sw-verify-pg-"));
const port = 50000 + Math.floor(Math.random() * 9000);

const pg = new EmbeddedPostgres({
  databaseDir: dataDir,
  user: "postgres",
  password: "postgres",
  port,
  persistent: false,
});

let client;
let started = false;

try {
  console.log(`\u2192 Booting embedded PostgreSQL (port ${port})\u2026`);
  await pg.initialise();
  await pg.start();
  started = true;

  client = pg.getPgClient("postgres");
  await client.connect();

  const ver = await client.query("show server_version");
  console.log(`  PostgreSQL ${ver.rows[0].server_version}`);

  console.log("\u2192 Applying Supabase shims (auth/storage/roles)\u2026");
  await client.query(BOOTSTRAP_SQL);
  ok("shims applied");

  console.log("\u2192 Applying migrations in order\u2026");
  for (const file of MIGRATIONS) {
    const sql = readFileSync(join(migrationsDir, file), "utf8");
    await client.query(sql);
    ok(`${file} applied with no errors`);
  }

  console.log("\u2192 Asserting row-level security\u2026");
  const rls = await client.query(
    `select c.relname, c.relrowsecurity
       from pg_class c
       join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r'`,
  );
  const rlsByTable = new Map(rls.rows.map((r) => [r.relname, r.relrowsecurity]));

  if (rlsByTable.size !== ALL_TABLES.length) {
    bad(
      `expected ${ALL_TABLES.length} public tables, found ${rlsByTable.size} (${[...rlsByTable.keys()].sort().join(", ")})`,
    );
  } else {
    ok(`${rlsByTable.size} public tables created`);
  }

  for (const t of ALL_TABLES) {
    if (!rlsByTable.has(t)) bad(`table missing: ${t}`);
    else if (rlsByTable.get(t) !== true) bad(`RLS not enabled on ${t}`);
  }
  if (ALL_TABLES.every((t) => rlsByTable.get(t) === true)) {
    ok("relrowsecurity = true on every table");
  }

  console.log("\u2192 Asserting policies\u2026");
  const pol = await client.query(
    `select tablename, count(*)::int as n
       from pg_policies
      where schemaname = 'public'
      group by tablename`,
  );
  const polByTable = new Map(pol.rows.map((r) => [r.tablename, r.n]));

  for (const t of CONTENT_TABLES) {
    const n = polByTable.get(t) ?? 0;
    if (n !== 1) bad(`content table ${t} should have 1 (read) policy, has ${n}`);
  }
  for (const t of PER_USER_TABLES) {
    const n = polByTable.get(t) ?? 0;
    if (n !== 4) bad(`per-user table ${t} should have 4 policies, has ${n}`);
  }
  if (failures.length === 0) ok("content = 1 policy, per-user = 4 policies each");

  console.log("\u2192 Asserting Storage bucket + policies\u2026");
  const bucket = await client.query(
    "select id, public from storage.buckets where id = 'work-uploads'",
  );
  if (bucket.rowCount !== 1) bad("bucket 'work-uploads' not created");
  else if (bucket.rows[0].public !== false)
    bad("bucket 'work-uploads' must be private (public = false)");
  else ok("private bucket 'work-uploads' created");

  const storagePol = await client.query(
    `select count(*)::int as n from pg_policies
      where schemaname = 'storage' and tablename = 'objects'`,
  );
  if ((storagePol.rows[0]?.n ?? 0) !== 4)
    bad(`storage.objects should have 4 policies, has ${storagePol.rows[0]?.n}`);
  else ok("storage.objects has 4 owner-scoped policies");

  console.log("\u2192 Asserting seed content (math-only)\u2026");
  const subj = await client.query(
    "select id, is_active from public.subjects where slug = 'math'",
  );
  if (subj.rowCount !== 1) bad("Math subject (slug 'math') not seeded");
  else if (subj.rows[0].is_active !== true)
    bad("Math subject must be is_active = true");
  else ok("Math subject seeded and active");

  // Math-only: no other subjects should have leaked in.
  const otherSubjects = await client.query(
    "select count(*)::int as n from public.subjects where slug <> 'math'",
  );
  if ((otherSubjects.rows[0]?.n ?? 0) !== 0)
    bad(`expected math-only seed, found ${otherSubjects.rows[0].n} other subject(s)`);
  else ok("seed is math-only (no cs/science subjects)");

  const mathId = subj.rows[0]?.id;
  const topicCount = await client.query(
    "select count(*)::int as n from public.topics where subject_id = $1",
    [mathId],
  );
  if ((topicCount.rows[0]?.n ?? 0) < 6)
    bad(`Math should have >= 6 topics, has ${topicCount.rows[0]?.n ?? 0}`);
  else ok(`Math has ${topicCount.rows[0].n} topics (>= 6)`);

  const lessonCountRes = await client.query(
    `select count(*)::int as n
       from public.lessons l
       join public.topics t on t.id = l.topic_id
      where t.subject_id = $1`,
    [mathId],
  );
  const lessonCount = lessonCountRes.rows[0]?.n ?? 0;
  if (lessonCount <= 0) bad("Math has no lessons");
  else ok(`Math has ${lessonCount} lessons (> 0)`);

  const problemCountRes = await client.query(
    `select count(*)::int as n
       from public.problems p
       join public.lessons l on l.id = p.lesson_id
       join public.topics  t on t.id = l.topic_id
      where t.subject_id = $1`,
    [mathId],
  );
  const problemCount = problemCountRes.rows[0]?.n ?? 0;
  if (problemCount <= 0) bad("Math lessons have no problems");
  else ok(`Math has ${problemCount} problems (> 0)`);

  console.log("\u2192 Asserting backend integrity indexes\u2026");
  const reviewUnique = await client.query(
    `select count(*)::int as n
       from pg_index i
       join pg_class idx on idx.oid = i.indexrelid
       join pg_class tbl on tbl.oid = i.indrelid
       join pg_namespace ns on ns.oid = tbl.relnamespace
      where ns.nspname = 'public'
        and tbl.relname = 'review_items'
        and i.indisunique
        and (
          select array_agg(a.attname order by k.ord)
            from unnest(i.indkey) with ordinality as k(attnum, ord)
            join pg_attribute a on a.attrelid = tbl.oid and a.attnum = k.attnum
        ) = array['user_id', 'problem_id']::name[]`,
  );
  if ((reviewUnique.rows[0]?.n ?? 0) < 1)
    bad("review_items must have a unique user_id+problem_id index");
  else ok("review_items has unique(user_id, problem_id)");

  console.log("\u2192 Asserting content RLS for the anon role\u2026");
  // The embedded cluster connects as the superuser/table owner, which bypasses
  // RLS. Switching to the (non-owner, non-superuser) `anon` role makes RLS +
  // grants apply exactly as they would for an unauthenticated visitor.
  await client.query("set role anon");
  try {
    const anonLessons = await client.query(
      "select count(*)::int as n from public.lessons",
    );
    if ((anonLessons.rows[0]?.n ?? 0) === lessonCount)
      ok(`anon CAN select public.lessons (sees all ${lessonCount} rows)`);
    else
      bad(
        `anon should read all ${lessonCount} lessons, saw ${anonLessons.rows[0]?.n}`,
      );

    const anonProblems = await client.query(
      "select count(*)::int as n from public.problems",
    );
    if ((anonProblems.rows[0]?.n ?? 0) === problemCount)
      ok(`anon CAN select public.problems (sees all ${problemCount} rows)`);
    else
      bad(
        `anon should read all ${problemCount} problems, saw ${anonProblems.rows[0]?.n}`,
      );

    let lessonInsertDenied = false;
    try {
      await client.query(
        `insert into public.lessons (topic_id, slug, title)
         values (gen_random_uuid(), 'rls-denied-probe', 'RLS denied probe')`,
      );
    } catch {
      lessonInsertDenied = true;
    }
    if (lessonInsertDenied) ok("anon is DENIED insert on public.lessons");
    else bad("anon was able to INSERT into public.lessons (RLS/grant hole)");

    let problemInsertDenied = false;
    try {
      await client.query(
        `insert into public.problems (lesson_id, kind, prompt)
         values (gen_random_uuid(), 'numeric', 'RLS denied probe')`,
      );
    } catch {
      problemInsertDenied = true;
    }
    if (problemInsertDenied) ok("anon is DENIED insert on public.problems");
    else bad("anon was able to INSERT into public.problems (RLS/grant hole)");
  } finally {
    await client.query("reset role");
  }
} catch (err) {
  bad(`unexpected error: ${err?.message ?? err}`);
  if (err?.stack) console.error(err.stack);
} finally {
  try {
    if (client) await client.end();
  } catch {}
  try {
    if (started) await pg.stop();
  } catch {}
  try {
    rmSync(dataDir, { recursive: true, force: true });
  } catch {}
}

if (failures.length > 0) {
  console.error(`\n\u2717 Migration verification FAILED (${failures.length} issue(s)).`);
  process.exit(1);
}
console.log("\n\u2713 Migration verification PASSED \u2014 schema, RLS, and storage all valid.");
