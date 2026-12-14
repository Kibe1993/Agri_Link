import { test } from "@playwright/test";

const SUPABASE_AVAILABLE = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

test.describe("State Consistency — frontend reflects backend", () => {
  test.skip(!SUPABASE_AVAILABLE, "Requires running dev server + local Supabase + Clerk test users");

  test("after 'save listing to favorites' → UI shows Saved + favorite table has row + re-fetch includes listing", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users and local Supabase");
    throw new Error("Not implemented");
  });

  test("after 'save search' → UI shows saved search + saved_search table has row + matches appear", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users and local Supabase");
    throw new Error("Not implemented");
  });

  test("after 'dismiss recommendation' → UI hides + recommendation_feedback table has row + future recommendations exclude", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users and local Supabase");
    throw new Error("Not implemented");
  });

  test("after 'contact seller' → UI shows contacted + behavioural_event table has row + contacted sellers list includes", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users and local Supabase");
    throw new Error("Not implemented");
  });

  test("after 'publish listing' → UI shows pending review + listing status is pending_review in DB + moderation queue includes", async ({ page }) => {
    test.skip(true, "E2E skeleton — implement with Clerk test users and local Supabase");
    throw new Error("Not implemented");
  });
});