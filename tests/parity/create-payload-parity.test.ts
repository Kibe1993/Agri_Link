import { describe, it, expect } from "vitest";
import { buildCanonicalPayload, createListingSchema } from "@listing-shared/index";
import type { CanonicalFormState, ListingType } from "@listing-shared/index";

/**
 * 8-scenario parity test (spec §5.5.1.4).
 *
 * Since both clients use the same `buildCanonicalPayload` + `createListingSchema`,
 * this test guards against future divergence by asserting the builder output is
 * canonical for each scenario. If both clients call the same builder, their
 * payloads are byte-for-byte identical by construction.
 */

const BASE_FORM_STATE: CanonicalFormState = {
  category_id: "550e8400-e29b-41d4-a716-446655440000",
  custom_category: null,
  title: "Test listing",
  description: "A test listing",
  price: 500,
  price_type: "fixed",
  price_unit: "KES",
  quantity_available: 100,
  quantity_unit: "kg",
  condition: "new",
  location_id: "550e8400-e29b-41d4-a716-446655440001",
  locality: "550e8400-e29b-41d4-a716-446655440002",
  attributes: {},
  type_specific: {},
  contact_preferences: { telephone: true, whatsapp: true },
  images: [],
};

function buildAndParse(formState: CanonicalFormState, listingType: ListingType) {
  const payload = buildCanonicalPayload(formState, listingType);
  const result = createListingSchema.safeParse(payload);
  return { payload, result };
}

describe("create-payload-parity: 8 scenarios (spec §5.5.1.4)", () => {
  it("(a) Produce fixed + type-specific", () => {
    const formState: CanonicalFormState = {
      ...BASE_FORM_STATE,
      type_specific: { harvest_date: "2026-01-01", organic_certification: "Organic" },
    };
    const { payload, result } = buildAndParse(formState, "produce");
    expect(result.success).toBe(true);
    expect(payload.activity).toBe("sell_produce");
    expect(payload.price_type).toBe("fixed");
    expect(payload.price).toBe(500);
    expect((payload.attributes as { type_specific: unknown }).type_specific).toEqual({
      harvest_date: "2026-01-01",
      organic_certification: "Organic",
    });
  });

  it("(b) Products fixed + brand/model/warranty", () => {
    const formState: CanonicalFormState = {
      ...BASE_FORM_STATE,
      type_specific: { brand: "Acme", model: "X-100", warranty: "1 year" },
    };
    const { payload, result } = buildAndParse(formState, "products");
    expect(result.success).toBe(true);
    expect(payload.activity).toBe("advertise_inputs");
    expect((payload.attributes as { type_specific: unknown }).type_specific).toEqual({
      brand: "Acme",
      model: "X-100",
      warranty: "1 year",
    });
  });

  it("(c) Services quote + pricing_model/service_area", () => {
    const formState: CanonicalFormState = {
      ...BASE_FORM_STATE,
      price_type: "quote",
      price: null,
      type_specific: { pricing_model: "hourly", service_area: "Nairobi" },
    };
    const { payload, result } = buildAndParse(formState, "services");
    expect(result.success).toBe(true);
    expect(payload.activity).toBe("offer_service");
    expect(payload.price_type).toBe("quote");
    expect(payload.price).toBeNull();
  });

  it("(d) Finance quote + offering_type/interest_rate", () => {
    const formState: CanonicalFormState = {
      ...BASE_FORM_STATE,
      price_type: "quote",
      price: null,
      type_specific: { offering_type: "loan", interest_rate: "12%" },
    };
    const { payload, result } = buildAndParse(formState, "finance");
    expect(result.success).toBe(true);
    expect(payload.activity).toBe("publish_institutional_offering");
    expect(payload.price_type).toBe("quote");
    expect(payload.price).toBeNull();
  });

  it("(e) Custom category", () => {
    const formState: CanonicalFormState = {
      ...BASE_FORM_STATE,
      category_id: null,
      custom_category: "Rare heirloom seeds",
    };
    const { payload, result } = buildAndParse(formState, "produce");
    expect(result.success).toBe(true);
    expect(payload.category_id).toBeNull();
    expect(payload.custom_category).toBe("Rare heirloom seeds");
  });

  it("(f) County + locality", () => {
    const formState: CanonicalFormState = {
      ...BASE_FORM_STATE,
      location_id: "550e8400-e29b-41d4-a716-446655440010",
      locality: "550e8400-e29b-41d4-a716-446655440011",
    };
    const { payload, result } = buildAndParse(formState, "produce");
    expect(result.success).toBe(true);
    expect(payload.location_id).toBe("550e8400-e29b-41d4-a716-446655440010");
    expect(payload.locality).toBe("550e8400-e29b-41d4-a716-446655440011");
  });

  it("(g) Empty optional fields → null (D4/D8/D9/D10/D11)", () => {
    const formState: CanonicalFormState = {
      ...BASE_FORM_STATE,
      price_type: "quote",
      price: null,
      description: null,
      price_unit: null,
      quantity_available: null,
      quantity_unit: null,
    };
    const { payload, result } = buildAndParse(formState, "services");
    expect(result.success).toBe(true);
    expect(payload.description).toBeNull();
    expect(payload.price).toBeNull();
    expect(payload.price_unit).toBeNull();
    expect(payload.quantity_available).toBeNull();
    expect(payload.quantity_unit).toBeNull();
  });

  it("(h) Contact preferences both off", () => {
    const formState: CanonicalFormState = {
      ...BASE_FORM_STATE,
      contact_preferences: { telephone: false, whatsapp: false },
    };
    const { payload, result } = buildAndParse(formState, "produce");
    expect(result.success).toBe(true);
    expect(payload.contact_preferences).toEqual({ telephone: false, whatsapp: false });
  });
});