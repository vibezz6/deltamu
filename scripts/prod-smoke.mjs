#!/usr/bin/env node

import { fileURLToPath } from "node:url";

export const DEFAULT_SMOKE_URL = "https://simplework-one.vercel.app";

export function normalizeBaseUrl(url) {
  return url.replace(/\/+$/, "");
}

export async function checkRoot(baseUrl, fetchImpl = fetch) {
  const response = await fetchImpl(`${baseUrl}/`, { redirect: "manual" });
  if (response.status !== 200) {
    throw new Error(`Expected / to return 200, got ${response.status}`);
  }
  console.log(`✓ / returned 200 (${baseUrl})`);
}

export async function checkDashboardRedirect(baseUrl, fetchImpl = fetch) {
  const response = await fetchImpl(`${baseUrl}/dashboard`, { redirect: "manual" });
  const location = response.headers.get("location") ?? "";
  const isRedirect = response.status === 302 || response.status === 307 || response.status === 308;
  if (!isRedirect || !location.includes("/login")) {
    throw new Error(
      `Expected /dashboard to redirect to /login, got ${response.status} location=${location || "<none>"}`,
    );
  }
  console.log(`✓ /dashboard redirected to ${location} (${response.status})`);
}

export async function runSmoke({
  baseUrl = normalizeBaseUrl(process.env.SIMPLEWORK_SMOKE_URL ?? DEFAULT_SMOKE_URL),
  fetchImpl = fetch,
} = {}) {
  await checkRoot(baseUrl, fetchImpl);
  await checkDashboardRedirect(baseUrl, fetchImpl);
  console.log("Production smoke passed.");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    await runSmoke();
  } catch (error) {
    console.error("Production smoke failed.");
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
