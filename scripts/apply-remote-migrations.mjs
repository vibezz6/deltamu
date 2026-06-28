// Applies supabase/migrations/*.sql to the remote Supabase Postgres in order.
// Tries the direct host, then probes the IPv4 session pooler across regions.
// Connection comes from env (SUPABASE_DB_*, NEXT_PUBLIC_SUPABASE_URL). Run with:
//   node --env-file=.env.local scripts/apply-remote-migrations.mjs
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import pg from "pg";

const { Client } = pg;
const dir = "supabase/migrations";
const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();

const ref = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").match(
  /https:\/\/([a-z0-9]+)\.supabase\.co/,
)?.[1];
const password = process.env.SUPABASE_DB_PASSWORD;

const regions = [
  "us-west-2", "us-east-1", "us-east-2", "us-west-1", "ca-central-1",
  "eu-central-1", "eu-central-2", "eu-west-1", "eu-west-2", "eu-west-3",
  "eu-north-1", "ap-south-1", "ap-southeast-1", "ap-southeast-2",
  "ap-northeast-1", "ap-northeast-2", "ap-east-1", "sa-east-1",
];

const candidates = [];
if (process.env.SUPABASE_DB_HOST) {
  candidates.push({
    label: "direct",
    host: process.env.SUPABASE_DB_HOST,
    port: 5432,
    user: process.env.SUPABASE_DB_USER || "postgres",
  });
}
for (const prefix of ["aws-0", "aws-1"]) {
  for (const r of regions) {
    candidates.push({
      label: `${prefix}-${r}`,
      host: `${prefix}-${r}.pooler.supabase.com`,
      port: 5432,
      user: `postgres.${ref}`,
    });
  }
}

async function connect(c) {
  const client = new Client({
    host: c.host,
    port: c.port,
    user: c.user,
    password,
    database: "postgres",
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 7000,
    query_timeout: 60000,
  });
  await client.connect();
  return client;
}

let client = null;
let used = null;
for (const c of candidates) {
  try {
    client = await connect(c);
    used = c;
    break;
  } catch {
    // try next candidate
  }
}

if (!client) {
  console.error("COULD_NOT_CONNECT — direct host + pooler probe all failed.");
  process.exit(2);
}

try {
  console.log("connected via", used.label, `(${used.host})`);
  for (const f of files) {
    process.stdout.write(`applying ${f} ... `);
    await client.query(readFileSync(path.join(dir, f), "utf8"));
    console.log("ok");
  }
  const q = async (sql) => (await client.query(sql)).rows[0].n;
  const subjects = await q("select count(*)::int n from public.subjects where is_active");
  const topics = await q("select count(*)::int n from public.topics");
  const lessons = await q("select count(*)::int n from public.lessons");
  const problems = await q("select count(*)::int n from public.problems");
  const rls = await q(
    "select count(*)::int n from pg_class where relrowsecurity and relnamespace = 'public'::regnamespace",
  );
  const bucket = await q("select count(*)::int n from storage.buckets where id = 'work-uploads'");
  console.log(
    `VERIFY subjects_active=${subjects} topics=${topics} lessons=${lessons} problems=${problems} rls_public_tables=${rls} work_uploads_bucket=${bucket}`,
  );
  console.log("ALL MIGRATIONS APPLIED + VERIFIED");
} catch (err) {
  console.error("MIGRATION FAILED:", err.message);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
