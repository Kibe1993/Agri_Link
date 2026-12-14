import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("Image Upload — storage bucket policies", () => {
  it("authenticated seller can upload to listing-images bucket for own listing", async () => {
    expect.fail("Not implemented — requires Supabase storage + seeded listing");
  });

  it("anon cannot upload to listing-images bucket", async () => {
    expect.fail("Not implemented");
  });

  it("seller A cannot upload image for seller B's listing", async () => {
    expect.fail("Not implemented");
  });

  it("rejects upload exceeding max file size (5MB)", async () => {
    expect.fail("Not implemented");
  });

  it("rejects upload with disallowed MIME type (e.g. application/pdf)", async () => {
    expect.fail("Not implemented");
  });

  it("rejects upload with spoofed extension (file.exe named file.jpg)", async () => {
    expect.fail("Not implemented");
  });

  it("owner can delete own listing image", async () => {
    expect.fail("Not implemented");
  });

  it("non-owner cannot delete another seller's listing image", async () => {
    expect.fail("Not implemented");
  });

  it("public can read listing images via public URL", async () => {
    expect.fail("Not implemented");
  });

  it("upload creates listing_image row linked to listing", async () => {
    expect.fail("Not implemented");
  });

  it("listing cannot exceed max image count (8)", async () => {
    expect.fail("Not implemented");
  });
});