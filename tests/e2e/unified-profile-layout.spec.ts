import { test } from "@playwright/test";

const SUPABASE_AVAILABLE = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY,
);

test.describe("Unified profile — mobile + desktop layout", () => {
  test.skip(!SUPABASE_AVAILABLE, "Requires running dev server + local Supabase + Clerk test users");

  test("mobile: /profile/[username] renders with bottom nav", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("mobile: profile nav uses bottom-sheet or compact tabs", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("mobile: touch targets are >= 44px", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("mobile: /create activity selector renders as full-width cards", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("desktop: /profile/[username] uses 80% width container", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("desktop: profile nav renders as sidebar or horizontal tabs", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("desktop: /create renders activity selector in grid layout", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });

  test("desktop: /admin/pricing-brackets renders 80% width management table", async () => {
    test.skip(true, "E2E skeleton — implement with Clerk test users");
    throw new Error("Not implemented");
  });
});