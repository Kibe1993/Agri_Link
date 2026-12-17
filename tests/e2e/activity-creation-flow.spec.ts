import { test } from "@playwright/test";

const SUPABASE_AVAILABLE = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY,
);

test.describe("Activity creation flow — selector → workflow → publish", () => {
  test.skip(!SUPABASE_AVAILABLE, "Requires running dev server + local Supabase + Clerk test users");

  test("/create renders activity selector with 8 activities", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("selecting sell_produce navigates to /create/sell_produce", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("classification preview updates on category change (debounced)", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("start_discussion shows no payment confirmation (free)", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("sell_produce shows payment confirmation with M-Pesa + credit options", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("form validation prevents submit with missing required fields", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("successful commercial post creation redirects to listing page", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("successful community post creation publishes immediately (no payment)", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });
});