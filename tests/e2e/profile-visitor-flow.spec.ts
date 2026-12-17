import { test } from "@playwright/test";

const SUPABASE_AVAILABLE = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY,
);

test.describe("Profile visitor flow — public access + private denial", () => {
  test.skip(!SUPABASE_AVAILABLE, "Requires running dev server + local Supabase + Clerk test users");

  test("visitor visits /profile/[username] and sees public data only", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("visitor does not see credit balance on public profile", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("visitor does not see payment history on public profile", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("visitor attempting /profile/[username]/credits is redirected or 403", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("visitor attempting /profile/[username]/payments is redirected or 403", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("visitor attempting /profile/[username]/settings is redirected or 403", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("visitor can see public posts on /profile/[username]/posts", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("non-existent username shows 404 or not-found page", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });
});