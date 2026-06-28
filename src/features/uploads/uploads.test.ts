import { describe, it, expect } from "vitest";
import {
  MAX_UPLOAD_BYTES,
  ACCEPT_ATTR,
  extensionForMime,
  formatBytes,
  isAcceptedMime,
  validateImageFile,
} from "@/features/uploads/validation";
import { buildStoragePath, lessonPrefix, sanitizeSegment } from "@/features/uploads/paths";

describe("upload validation — MIME allowlist", () => {
  it("accepts jpeg, png, webp, and heic/heif images", () => {
    for (const mime of ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]) {
      const r = validateImageFile({ name: `work.${mime.split("/")[1]}`, type: mime, size: 1024 });
      expect(r.ok).toBe(true);
    }
  });

  it("rejects non-image and disallowed image types with a friendly message", () => {
    const pdf = validateImageFile({ name: "work.pdf", type: "application/pdf", size: 1024 });
    expect(pdf.ok).toBe(false);
    if (!pdf.ok) expect(pdf.message).toMatch(/JPG, PNG, WebP, or HEIC/i);

    const gif = validateImageFile({ name: "anim.gif", type: "image/gif", size: 1024 });
    expect(gif.ok).toBe(false);
  });

  it("the accept attribute advertises exactly the allowlist", () => {
    expect(ACCEPT_ATTR).toBe("image/jpeg,image/png,image/webp,image/heic,image/heif");
    expect(isAcceptedMime("image/png")).toBe(true);
    expect(isAcceptedMime("image/svg+xml")).toBe(false);
  });
});

describe("upload validation — size cap", () => {
  it("rejects an image over the 10MB cap", () => {
    const r = validateImageFile({ name: "huge.jpg", type: "image/jpeg", size: MAX_UPLOAD_BYTES + 1 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toMatch(/under 10 MB/i);
  });

  it("accepts an image exactly at the cap, rejects an empty file", () => {
    expect(validateImageFile({ name: "ok.jpg", type: "image/jpeg", size: MAX_UPLOAD_BYTES }).ok).toBe(true);
    const empty = validateImageFile({ name: "empty.jpg", type: "image/jpeg", size: 0 });
    expect(empty.ok).toBe(false);
    if (!empty.ok) expect(empty.message).toMatch(/empty/i);
  });
});

describe("formatBytes", () => {
  it("renders human sizes", () => {
    expect(formatBytes(0)).toBe("0 KB");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(920 * 1024)).toBe("920 KB");
    expect(formatBytes(10 * 1024 * 1024)).toBe("10 MB");
    expect(formatBytes(Math.round(4.7 * 1024 * 1024))).toBe("4.7 MB");
  });
});

describe("extensionForMime", () => {
  it("prefers the MIME, falls back to the filename, then jpg", () => {
    expect(extensionForMime("image/png")).toBe("png");
    expect(extensionForMime("image/jpeg")).toBe("jpg");
    expect(extensionForMime("image/heic")).toBe("heic");
    expect(extensionForMime("application/octet-stream", "scan.PNG")).toBe("png");
    expect(extensionForMime("application/octet-stream", "noext")).toBe("jpg");
  });
});

describe("storage key convention", () => {
  it("sanitises a slug into a safe folder segment", () => {
    expect(sanitizeSegment("Integers & Absolute Value")).toBe("integers-absolute-value");
    expect(sanitizeSegment("///")).toBe("lesson");
  });

  it("builds {user_id}/{lesson}/{uuid}.{ext} under the owner prefix", () => {
    const path = buildStoragePath("user-123", "lesson-abc", "uuid-1", "jpg");
    expect(path).toBe("user-123/lesson-abc/uuid-1.jpg");
    expect(path.startsWith(`${lessonPrefix("user-123", "lesson-abc")}/`)).toBe(true);
  });
});
