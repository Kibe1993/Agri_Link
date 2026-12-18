import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("FK — history table protection", () => {
  it("delete from profile where id=<profile with payments> → FK violation (RESTRICT)", async () => {
    expect.fail("Not implemented — requires local Supabase + seeded profile with payments");
  });

  it("delete from listing → listing_status_history survives with listing_id=null (SET NULL)", async () => {
    expect.fail("Not implemented — requires local Supabase + seeded listing with status history");
  });

  it("delete from payment with callbacks → FK violation (RESTRICT)", async () => {
    expect.fail("Not implemented — requires local Supabase + seeded payment with callback_event");
  });

  it("delete from listing → entity_media survives (no FK, intentional)", async () => {
    expect.fail("Not implemented — requires local Supabase + seeded listing with media");
  });
});