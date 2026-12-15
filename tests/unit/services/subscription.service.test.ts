import { describe, it, expect } from "vitest";
import { subscriptionPackageSchema, subscriptionStatusSchema } from "@/schemas/subscription.schema";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe("subscription.schema — validation", () => {
  it("subscriptionPackageSchema accepts all valid packages", () => {
    expect(subscriptionPackageSchema.safeParse("starter").success).toBe(true);
    expect(subscriptionPackageSchema.safeParse("growth").success).toBe(true);
    expect(subscriptionPackageSchema.safeParse("premium").success).toBe(true);
  });

  it("subscriptionPackageSchema rejects invalid package", () => {
    expect(subscriptionPackageSchema.safeParse("invalid").success).toBe(false);
  });

  it("subscriptionStatusSchema accepts all valid statuses", () => {
    expect(subscriptionStatusSchema.safeParse("active").success).toBe(true);
    expect(subscriptionStatusSchema.safeParse("expired").success).toBe(true);
    expect(subscriptionStatusSchema.safeParse("cancelled").success).toBe(true);
    expect(subscriptionStatusSchema.safeParse("suspended").success).toBe(true);
  });
});

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Subscription Service — lifecycle (P8-R4, P8-R5, Corrections 1, 4)",
  () => {
    it("getActiveSubscription returns subscription with most remaining listings", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("getActiveSubscription excludes expired subscriptions", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("consumeSubscriptionListing atomically decrements remaining_listings", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("consumeSubscriptionListing returns false when no remaining listings", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("checkAndConsumeSubscription checks org subscriptions too", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("hasFeature checks subscription features jsonb", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);