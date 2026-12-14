import { test } from "@playwright/test";

const SUPABASE_AVAILABLE = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

test.describe("Seller Workflows — end-to-end verification", () => {
  test.skip(!SUPABASE_AVAILABLE, "Requires running dev server + local Supabase + Clerk test users");

  test("workflow 1: registration → onboarding → dashboard", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users and local Supabase");
    throw new Error("Not implemented");
  });

  test("workflow 2: create listing (7-step wizard) → upload images → save draft", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users and local Supabase");
    throw new Error("Not implemented");
  });

  test("workflow 3: purchase credits → pay listing fee → publication → pending review", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users and local Supabase");
    throw new Error("Not implemented");
  });

  test("workflow 4: moderation approval → listing active → appears in search", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users and local Supabase");
    throw new Error("Not implemented");
  });

  test("workflow 5: edit listing (without credit consumption) → manage listings", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users and local Supabase");
    throw new Error("Not implemented");
  });

  test("workflow 6: confirm availability → view dashboard statistics (from actual data)", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users and local Supabase");
    throw new Error("Not implemented");
  });

  test("workflow 7: mark sold → pause → reactivate", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users and local Supabase");
    throw new Error("Not implemented");
  });
});