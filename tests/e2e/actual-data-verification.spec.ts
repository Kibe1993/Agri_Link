import { test } from "@playwright/test";

const SUPABASE_AVAILABLE = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

test.describe("Actual Data Verification — no placeholder figures", () => {
  test.skip(!SUPABASE_AVAILABLE, "Requires running dev server + local Supabase + Clerk test users");

  test("admin overview stats match DB queries", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users and local Supabase");
    throw new Error("Not implemented");
  });

  test("seller dashboard stats match DB queries", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users and local Supabase");
    throw new Error("Not implemented");
  });

  test("buyer dashboard stats match DB queries", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users and local Supabase");
    throw new Error("Not implemented");
  });

  test("saved-search analytics match DB queries", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users and local Supabase");
    throw new Error("Not implemented");
  });

  test("recommendation analytics match DB queries", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users and local Supabase");
    throw new Error("Not implemented");
  });
});