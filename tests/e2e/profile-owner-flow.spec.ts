import { test } from "@playwright/test";

const SUPABASE_AVAILABLE = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY,
);

test.describe("Profile owner flow — full journey", () => {
  test.skip(!SUPABASE_AVAILABLE, "Requires running dev server + local Supabase + Clerk test users");

  test("register → simplified onboarding → /profile/[username]", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("owner views own profile overview with listing counts", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("owner navigates to /profile/[username]/posts and sees own posts", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("owner navigates to /profile/[username]/credits and sees balance", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("owner navigates to /profile/[username]/payments and sees history", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("owner navigates to /profile/[username]/settings and can update", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("owner creates post via /create → activity selector → workflow", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("owner buys credits via /profile/[username]/credits/purchase", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("owner manages listings (edit, reclassify, delete)", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });
});