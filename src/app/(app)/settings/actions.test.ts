import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  }),
}));
vi.mock("@/lib/supabase/env", () => ({ isSupabaseConfigured: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/supabase/service", () => ({
  createServiceRoleClient: vi.fn(),
  isServiceRoleConfigured: vi.fn(),
}));

import { redirect } from "next/navigation";
import { WORK_BUCKET } from "@/features/uploads/paths";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import {
  createServiceRoleClient,
  isServiceRoleConfigured,
} from "@/lib/supabase/service";
import { deleteAccountAction } from "./actions";

function makeDeleteContext({
  storageError = null,
}: {
  storageError?: { message: string } | null;
} = {}) {
  const uploadsQuery = {
    select: vi.fn(() => uploadsQuery),
    eq: vi.fn(async () => ({
      data: [
        { storage_path: "user-1/math/work-a.png" },
        { storage_path: "other-user/math/skip.png" },
        { storage_path: "user-1/math/work-a.png" },
        { storage_path: "user-1/math/work-b.png" },
        { storage_path: null },
      ],
      error: null,
    })),
  };
  const storageBucket = {
    list: vi.fn(async (prefix: string) => {
      if (prefix === "user-1") {
        return {
          data: [{ name: "math" }, { name: "geometry" }, { name: ".emptyFolderPlaceholder" }],
          error: null,
        };
      }
      if (prefix === "user-1/math") {
        return {
          data: [
            { name: "work-a.png" },
            { name: "orphan.png" },
            { name: ".emptyFolderPlaceholder" },
          ],
          error: null,
        };
      }
      if (prefix === "user-1/geometry") {
        return { data: [{ name: "work-c.png" }], error: null };
      }
      throw new Error(`Unexpected storage prefix ${prefix}`);
    }),
    remove: vi.fn(async () => ({ error: storageError })),
  };
  const supabase = {
    auth: {
      getUser: vi.fn(async () => ({ data: { user: { id: "user-1" } } })),
      signOut: vi.fn(async () => ({ error: null })),
    },
    from: vi.fn((table: string) => {
      if (table !== "uploads") throw new Error(`Unexpected table ${table}`);
      return uploadsQuery;
    }),
    storage: {
      from: vi.fn(() => storageBucket),
    },
  };
  const admin = {
    auth: {
      admin: {
        deleteUser: vi.fn(async () => ({ error: null })),
      },
    },
  };
  return { admin, storageBucket, supabase, uploadsQuery };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(isSupabaseConfigured).mockReturnValue(true);
  vi.mocked(isServiceRoleConfigured).mockReturnValue(true);
});

describe("deleteAccountAction — storage cleanup", () => {
  it("removes owned upload storage objects before deleting the auth user", async () => {
    const { admin, storageBucket, supabase, uploadsQuery } = makeDeleteContext();
    vi.mocked(createClient).mockResolvedValue(supabase as never);
    vi.mocked(createServiceRoleClient).mockReturnValue(admin as never);

    await expect(deleteAccountAction()).rejects.toThrow("NEXT_REDIRECT:/");

    expect(uploadsQuery.select).toHaveBeenCalledWith("storage_path");
    expect(supabase.storage.from).toHaveBeenCalledWith(WORK_BUCKET);
    expect(storageBucket.remove).toHaveBeenCalledWith([
      "user-1/math/work-a.png",
      "user-1/math/work-b.png",
      "user-1/math/orphan.png",
      "user-1/geometry/work-c.png",
    ]);
    expect(admin.auth.admin.deleteUser).toHaveBeenCalledWith("user-1");
    expect(supabase.auth.signOut).toHaveBeenCalled();
    expect(redirect).toHaveBeenCalledWith("/");
  });

  it("stops account deletion if owned storage cleanup fails", async () => {
    const { admin, storageBucket, supabase } = makeDeleteContext({
      storageError: { message: "storage remove failed" },
    });
    vi.mocked(createClient).mockResolvedValue(supabase as never);
    vi.mocked(createServiceRoleClient).mockReturnValue(admin as never);

    await expect(deleteAccountAction()).resolves.toEqual({
      ok: false,
      error: "storage remove failed",
    });

    expect(storageBucket.remove).toHaveBeenCalledWith([
      "user-1/math/work-a.png",
      "user-1/math/work-b.png",
      "user-1/math/orphan.png",
      "user-1/geometry/work-c.png",
    ]);
    expect(admin.auth.admin.deleteUser).not.toHaveBeenCalled();
    expect(supabase.auth.signOut).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });
});
