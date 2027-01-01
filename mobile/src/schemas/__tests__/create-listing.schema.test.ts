import { wizardFormSchema, listingConditionEnum, CONDITION_OPTIONS } from "@/schemas/create-listing.schema";

const VALID_CATEGORY_ID = "550e8400-e29b-41d4-a716-446655440000";

function makeValidInput() {
  return {
    category_id: VALID_CATEGORY_ID,
    title: "Test Listing",
    price: 1000,
  };
}

describe("create-listing.schema", () => {
  describe("wizardFormSchema", () => {
    it("accepts minimal valid input", () => {
      const result = wizardFormSchema.safeParse(makeValidInput());
      expect(result.success).toBe(true);
    });

    it("defaults condition to not_applicable", () => {
      const result = wizardFormSchema.safeParse(makeValidInput());
      if (result.success) {
        expect(result.data.condition).toBe("not_applicable");
      }
    });

    it("does not include media_uris in parsed output (form-only, D13)", () => {
      const result = wizardFormSchema.safeParse(makeValidInput());
      if (result.success) {
        expect(result.data).not.toHaveProperty("media_uris");
      }
    });

    it("rejects title shorter than 3 chars", () => {
      const input = { ...makeValidInput(), title: "ab" };
      expect(wizardFormSchema.safeParse(input).success).toBe(false);
    });

    it("rejects title over 200 chars", () => {
      const input = { ...makeValidInput(), title: "a".repeat(201) };
      expect(wizardFormSchema.safeParse(input).success).toBe(false);
    });

    it("rejects non-positive price", () => {
      const input = { ...makeValidInput(), price: 0 };
      expect(wizardFormSchema.safeParse(input).success).toBe(false);
    });

    it("rejects negative price", () => {
      const input = { ...makeValidInput(), price: -100 };
      expect(wizardFormSchema.safeParse(input).success).toBe(false);
    });

    it("rejects price over 10,000,000", () => {
      const input = { ...makeValidInput(), price: 10_000_001 };
      expect(wizardFormSchema.safeParse(input).success).toBe(false);
    });

    it("rejects invalid category_id", () => {
      const input = { ...makeValidInput(), category_id: "not-a-uuid" };
      expect(wizardFormSchema.safeParse(input).success).toBe(false);
    });

    it("accepts all valid conditions", () => {
      for (const condition of ["new", "used", "refurbished", "not_applicable"] as const) {
        const input = { ...makeValidInput(), condition };
        expect(wizardFormSchema.safeParse(input).success).toBe(true);
      }
    });

    it("rejects invalid condition", () => {
      const input = { ...makeValidInput(), condition: "broken" };
      expect(wizardFormSchema.safeParse(input).success).toBe(false);
    });

    it("accepts description at max length", () => {
      const input = { ...makeValidInput(), description: "a".repeat(5000) };
      expect(wizardFormSchema.safeParse(input).success).toBe(true);
    });

    it("rejects description over 5000 chars", () => {
      const input = { ...makeValidInput(), description: "a".repeat(5001) };
      expect(wizardFormSchema.safeParse(input).success).toBe(false);
    });

    it("accepts contact_preferences", () => {
      const input = { ...makeValidInput(), contact_preferences: { telephone: true, whatsapp: false } };
      expect(wizardFormSchema.safeParse(input).success).toBe(true);
    });

    it("never accepts status field", () => {
      const input = { ...makeValidInput(), status: "active" };
      const result = wizardFormSchema.safeParse(input);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).not.toHaveProperty("status");
      }
    });
  });

  describe("listingConditionEnum", () => {
    it("accepts valid conditions", () => {
      expect(listingConditionEnum.safeParse("new").success).toBe(true);
      expect(listingConditionEnum.safeParse("used").success).toBe(true);
    });

    it("rejects invalid condition", () => {
      expect(listingConditionEnum.safeParse("broken").success).toBe(false);
    });
  });

  describe("CONDITION_OPTIONS", () => {
    it("has 4 options", () => {
      expect(CONDITION_OPTIONS).toHaveLength(4);
    });

    it("each option has value and label", () => {
      for (const option of CONDITION_OPTIONS) {
        expect(typeof option.value).toBe("string");
        expect(typeof option.label).toBe("string");
      }
    });
  });
});