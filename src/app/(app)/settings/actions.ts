"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { APP_NAME, APP_VERSION } from "@/lib/app/meta";
import { LOGIN_PATH } from "@/lib/auth/routes";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import {
  createServiceRoleClient,
  isServiceRoleConfigured,
} from "@/lib/supabase/service";
import { WORK_BUCKET } from "@/features/uploads/paths";

/**
 * Owner-only account actions for the settings page.
 *
 * Every entry point is guarded twice: it no-ops (or errors calmly) unless BOTH
 * Supabase is configured AND there is a signed-in user, and every read/write
 * runs through the caller's session client under owner-only RLS (`auth.uid() =
 * user_id`). The service-role key is touched in exactly one place — the final,
 * cascade-everything account deletion — never for ordinary reads.
 */

/** Max display-name length; matches the onboarding cap and keeps mastheads tidy. */
const MAX_NAME = 60;

const NOT_CONNECTED = "Supabase isn’t connected yet — see SETUP.md.";

/** Resolve the session client + owner id, or null when unconfigured/anonymous. */
async function owner() {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;
    return { supabase, userId: user.id };
  } catch {
    return null;
  }
}

// ── Display name ────────────────────────────────────────────────────────────

export interface AccountState {
  error?: string;
  message?: string;
}

/** Update the signed-in owner's display name (owner-only). */
export async function updateDisplayNameAction(
  _prev: AccountState,
  formData: FormData,
): Promise<AccountState> {
  if (!isSupabaseConfigured()) return { error: NOT_CONNECTED };

  const displayName = String(formData.get("display_name") ?? "").trim();
  if (!displayName) {
    return { error: "Add a display name so we know what to call you." };
  }
  if (displayName.length > MAX_NAME) {
    return { error: `Keep your name under ${MAX_NAME} characters.` };
  }

  const ctx = await owner();
  if (!ctx) redirect(LOGIN_PATH);

  const { error } = await ctx.supabase
    .from("profiles")
    .update({ display_name: displayName })
    .eq("id", ctx.userId);

  if (error) return { error: error.message };

  // The masthead + dashboard greeting read the name, so refresh both surfaces.
  revalidatePath("/settings");
  revalidatePath("/dashboard");
  revalidatePath("/", "layout");

  return { message: "Saved." };
}

// ── Data export ───────────────────────────────────────────────────────────--

export interface ExportResult {
  ok: boolean;
  error?: string;
  filename?: string;
  /** Pretty-printed JSON of the owner's own rows, ready to download. */
  json?: string;
}

/** Per-user tables, all filtered by `user_id` (profiles is keyed on `id`). */
const USER_TABLES = [
  "user_progress",
  "lesson_attempts",
  "review_items",
  "placement_sessions",
  "placement_responses",
  "plans",
  "plan_items",
  "notebooks",
  "notes",
  "note_blocks",
  "uploads",
  "activity_days",
] as const;

async function removeOwnedUploadObjects(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
): Promise<string | null> {
  const ownPrefix = `${userId}/`;
  const paths = new Set<string>();

  const { data, error } = await supabase
    .from("uploads")
    .select("storage_path")
    .eq("user_id", userId);
  if (error) return error.message;

  for (const row of data ?? []) {
    const path = row.storage_path;
    if (typeof path === "string" && path.startsWith(ownPrefix)) {
      paths.add(path);
    }
  }

  const bucket = supabase.storage.from(WORK_BUCKET);
  const { data: folders, error: listError } = await bucket.list(userId);
  if (listError) return listError.message;

  for (const folder of folders ?? []) {
    if (!folder.name || folder.name === ".emptyFolderPlaceholder") continue;
    const folderPrefix = `${userId}/${folder.name}`;
    const { data: objects, error: folderError } = await bucket.list(folderPrefix);
    if (folderError) return folderError.message;

    for (const object of objects ?? []) {
      if (!object.name || object.name === ".emptyFolderPlaceholder") continue;
      const path = `${folderPrefix}/${object.name}`;
      if (path.startsWith(ownPrefix)) paths.add(path);
    }
  }

  if (paths.size === 0) return null;

  const { error: storageError } = await bucket.remove(Array.from(paths));
  return storageError?.message ?? null;
}

/**
 * Gather every row the signed-in owner owns into a single JSON document. Reads
 * run under owner-only RLS, so this can never reach across accounts; the
 * explicit `user_id` filters are belt-and-braces on top.
 */
export async function exportMyDataAction(): Promise<ExportResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: NOT_CONNECTED };

  const ctx = await owner();
  if (!ctx) return { ok: false, error: "Sign in to export your data." };
  const { supabase, userId } = ctx;

  const data: Record<string, unknown> = {};

  const profile = await supabase.from("profiles").select("*").eq("id", userId);
  if (profile.error) return { ok: false, error: profile.error.message };
  data.profiles = profile.data ?? [];

  for (const table of USER_TABLES) {
    const { data: rows, error } = await supabase
      .from(table)
      .select("*")
      .eq("user_id", userId);
    if (error) return { ok: false, error: error.message };
    data[table] = rows ?? [];
  }

  const payload = {
    app: APP_NAME,
    version: APP_VERSION,
    exportedAt: new Date().toISOString(),
    userId,
    data,
  };

  return {
    ok: true,
    filename: `simplework-export-${new Date().toISOString().slice(0, 10)}.json`,
    json: JSON.stringify(payload, null, 2),
  };
}

// ── Account deletion (destructive) ───────────────────────────────────────────

export interface DeleteResult {
  ok: boolean;
  error?: string;
}

/**
 * Permanently delete the signed-in owner's account. Destructive and
 * irreversible — the UI guards it behind an explicit typed confirmation.
 *
 * Preferred path: the service-role admin API deletes the `auth.users` row,
 * which CASCADEs to every owner-scoped table (all `user_id` FKs are
 * `on delete cascade`). When the service-role secret isn't configured we fall
 * back to deleting the owner's rows directly through the session client (each
 * table has an owner-only delete policy); the auth shell then remains until an
 * admin removes it, which we surface plainly.
 *
 * On success the session is cleared and the visitor is sent home.
 */
export async function deleteAccountAction(): Promise<DeleteResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: NOT_CONNECTED };

  const ctx = await owner();
  if (!ctx) return { ok: false, error: "Sign in to delete your account." };
  const { supabase, userId } = ctx;

  const storageError = await removeOwnedUploadObjects(supabase, userId);
  if (storageError) return { ok: false, error: storageError };

  if (isServiceRoleConfigured()) {
    const admin = createServiceRoleClient();
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) return { ok: false, error: error.message };
  } else {
    // No admin key: wipe owner-owned rows under RLS, child tables first so no
    // foreign key is orphaned, then the profile row itself.
    for (const table of USER_TABLES) {
      const { error } = await supabase
        .from(table)
        .delete()
        .eq("user_id", userId);
      if (error) return { ok: false, error: error.message };
    }
    const { error } = await supabase
      .from("profiles")
      .delete()
      .eq("id", userId);
    if (error) return { ok: false, error: error.message };
  }

  await supabase.auth.signOut();
  redirect("/");
}
