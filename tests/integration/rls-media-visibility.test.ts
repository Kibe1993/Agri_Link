import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("RLS — media visibility follows parent", () => {
  it("public SELECT on draft listing's entity_media → 0 rows", async () => {
    expect.fail("Not implemented — requires local Supabase + seeded draft listing with media");
  });

  it("public SELECT on published listing's entity_media → rows returned", async () => {
    expect.fail("Not implemented — requires local Supabase + seeded published listing with media");
  });

  it("owner SELECT on own draft listing's entity_media → rows returned", async () => {
    expect.fail("Not implemented — requires local Supabase + Clerk JWT + own draft listing");
  });

  it("non-owner authenticated SELECT on draft listing's entity_media → 0 rows", async () => {
    expect.fail("Not implemented — requires local Supabase + two test users");
  });

  it("public SELECT on suspended listing's entity_media → 0 rows", async () => {
    expect.fail("Not implemented — requires local Supabase + seeded suspended listing with media");
  });
});