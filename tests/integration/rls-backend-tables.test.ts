import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("RLS — backend tables", () => {
  describe("saved_search_match_queue", () => {
    it("anon INSERT → denied", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("authenticated INSERT → denied (service-role only)", async () => {
      expect.fail("Not implemented — requires local Supabase + Clerk JWT");
    });

    it("service_role INSERT → allowed", async () => {
      expect.fail("Not implemented — requires local Supabase + service role key");
    });
  });

  describe("behavioural_event", () => {
    it("anon INSERT → denied", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("authenticated INSERT own profile → allowed", async () => {
      expect.fail("Not implemented — requires local Supabase + Clerk JWT");
    });

    it("authenticated INSERT other profile → denied", async () => {
      expect.fail("Not implemented — requires local Supabase + two test users");
    });
  });

  describe("recommendation", () => {
    it("anon INSERT → denied", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("service_role INSERT → allowed", async () => {
      expect.fail("Not implemented — requires local Supabase + service role key");
    });
  });

  describe("saved_search_match", () => {
    it("anon INSERT → denied", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("service_role INSERT → allowed", async () => {
      expect.fail("Not implemented — requires local Supabase + service role key");
    });
  });
});