import { wizardFormSchema } from "@/schemas/create-listing.schema";
import { listingContextOnboardingSchema } from "@/schemas/onboarding-listing.schema";

describe("cross-platform data consistency", () => {
  describe("listing creation payload", () => {
    it("never includes status: 'active' in parsed output", () => {
      const input = {
        category_id: "550e8400-e29b-41d4-a716-446655440000",
        title: "Cross-platform test",
        price: 1000,
        status: "active",
      };
      const result = wizardFormSchema.safeParse(input);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).not.toHaveProperty("status");
      }
    });

    it("produces same shape regardless of extra fields", () => {
      const baseInput = {
        category_id: "550e8400-e29b-41d4-a716-446655440000",
        title: "Test listing",
        price: 500,
      };
      const withExtras = {
        ...baseInput,
        status: "active",
        is_featured: true,
        moderation_status: "approved",
      };

      const result1 = wizardFormSchema.safeParse(baseInput);
      const result2 = wizardFormSchema.safeParse(withExtras);

      expect(result1.success).toBe(true);
      expect(result2.success).toBe(true);
      if (result1.success && result2.success) {
        expect(result1.data).toEqual(result2.data);
      }
    });
  });

  describe("onboarding payload", () => {
    it("never includes listing_id in parsed output", () => {
      const input = {
        activities: ["sell_produce"],
        participation_mode: "individual" as const,
        listing_id: "550e8400-e29b-41d4-a716-446655440000",
      };
      const result = listingContextOnboardingSchema.safeParse(input);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).not.toHaveProperty("listing_id");
      }
    });
  });

  describe("field naming consistency", () => {
    it("uses snake_case for database fields", () => {
      const input = {
        category_id: "550e8400-e29b-41d4-a716-446655440000",
        title: "Test",
        price: 100,
        price_unit: "kg",
        quantity_available: 50,
        quantity_unit: "kg",
      };
      const result = wizardFormSchema.safeParse(input);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toHaveProperty("category_id");
        expect(result.data).toHaveProperty("price_unit");
        expect(result.data).toHaveProperty("quantity_available");
        expect(result.data).toHaveProperty("quantity_unit");
      }
    });
  });
});