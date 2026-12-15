import { test } from "@playwright/test";

const SUPABASE_AVAILABLE = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

test.describe("Mobile Responsiveness — all expanded marketplace features", () => {
  test.skip(!SUPABASE_AVAILABLE, "Requires running dev server + local Supabase + Clerk test users");

  test.use({ viewport: { width: 375, height: 667 } });

  test("onboarding: capability selection renders on mobile", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("onboarding: progressive steps render on mobile", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("buyer dashboard renders on mobile", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("seller dashboard renders on mobile", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("supplier dashboard renders on mobile", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("professional dashboard renders on mobile", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("institution dashboard renders on mobile", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("physical products marketplace renders on mobile", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("services marketplace renders on mobile", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("institutions marketplace renders on mobile", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("search filters are collapsible on mobile", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("cross-market discovery components render on mobile", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("admin pages render on mobile", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });
});