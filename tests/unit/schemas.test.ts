import { describe, it, expect } from "vitest";
import {
  listingStatusSchema,
  moderationStatusSchema,
  listingConditionSchema,
  createDraftSchema,
  updateListingSchema,
  fileMetadataSchema,
  validateAttributesAgainstCategory,
} from "@/schemas/listing.schema";
import {
  createBuyerRequestSchema,
  updateBuyerRequestSchema,
  buyerRequestStatusSchema,
} from "@/schemas/buyer-request.schema";
import { searchParamsSchema } from "@/schemas/search.schema";
import { parseDarajaCallback } from "@/schemas/callback.schema";
import type { CategoryAttribute } from "@/types/category.types";

describe("listingStatusSchema", () => {
  it("accepts all valid listing statuses", () => {
    const valid = [
      "draft",
      "awaiting_payment",
      "payment_processing",
      "pending_review",
      "corrections_requested",
      "active",
      "rejected",
      "sold",
      "expired",
      "paused",
      "suspended",
    ];
    for (const s of valid) {
      expect(listingStatusSchema.safeParse(s).success).toBe(true);
    }
  });

  it("rejects invalid status", () => {
    expect(listingStatusSchema.safeParse("invalid").success).toBe(false);
  });
});

describe("moderationStatusSchema", () => {
  it("accepts all valid moderation statuses", () => {
    for (const s of ["pending_review", "approved", "rejected", "corrections_requested"]) {
      expect(moderationStatusSchema.safeParse(s).success).toBe(true);
    }
  });

  it("rejects invalid", () => {
    expect(moderationStatusSchema.safeParse("active").success).toBe(false);
  });
});

describe("listingConditionSchema", () => {
  it("accepts all valid conditions", () => {
    for (const s of ["new", "used", "refurbished", "not_applicable"]) {
      expect(listingConditionSchema.safeParse(s).success).toBe(true);
    }
  });
});

describe("createDraftSchema", () => {
  const validInput = {
    category_id: "550e8400-e29b-41d4-a716-446655440000",
    title: "Organic Maize",
    price: 1500,
    price_unit: "bag",
    quantity_available: 100,
    quantity_unit: "bags",
    condition: "new",
    location_id: "550e8400-e29b-41d4-a716-446655440001",
    attributes: {},
  };

  it("accepts valid input", () => {
    expect(createDraftSchema.safeParse(validInput).success).toBe(true);
  });

  it("rejects title shorter than 3 chars", () => {
    expect(createDraftSchema.safeParse({ ...validInput, title: "ab" }).success).toBe(false);
  });

  it("rejects title longer than 200 chars", () => {
    expect(createDraftSchema.safeParse({ ...validInput, title: "a".repeat(201) }).success).toBe(false);
  });

  it("rejects non-positive price", () => {
    expect(createDraftSchema.safeParse({ ...validInput, price: 0 }).success).toBe(false);
    expect(createDraftSchema.safeParse({ ...validInput, price: -100 }).success).toBe(false);
  });

  it("rejects price exceeding maximum", () => {
    expect(createDraftSchema.safeParse({ ...validInput, price: 10_000_001 }).success).toBe(false);
  });

  it("rejects invalid category UUID", () => {
    expect(createDraftSchema.safeParse({ ...validInput, category_id: "not-a-uuid" }).success).toBe(false);
  });

  it("defaults condition to not_applicable", () => {
    const result = createDraftSchema.safeParse({ ...validInput, condition: undefined });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.condition).toBe("not_applicable");
    }
  });

  it("defaults attributes to empty object", () => {
    const { attributes: _a, ...withoutAttrs } = validInput;
    const result = createDraftSchema.safeParse(withoutAttrs);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.attributes).toEqual({});
    }
  });
});

describe("updateListingSchema", () => {
  it("accepts partial update", () => {
    expect(updateListingSchema.safeParse({ title: "Updated Title" }).success).toBe(true);
  });

  it("accepts status draft only", () => {
    expect(updateListingSchema.safeParse({ status: "draft" }).success).toBe(true);
  });

  it("rejects non-draft status from browser", () => {
    expect(updateListingSchema.safeParse({ status: "active" }).success).toBe(false);
    expect(updateListingSchema.safeParse({ status: "sold" }).success).toBe(false);
  });
});

describe("fileMetadataSchema", () => {
  it("accepts valid image metadata", () => {
    expect(
      fileMetadataSchema.safeParse({
        filename: "photo.jpg",
        content_type: "image/jpeg",
        size: 1024 * 1024,
      }).success,
    ).toBe(true);
  });

  it("rejects unsupported content type", () => {
    expect(
      fileMetadataSchema.safeParse({
        filename: "photo.gif",
        content_type: "image/gif",
        size: 1024,
      }).success,
    ).toBe(false);
  });

  it("rejects file larger than 5MB", () => {
    expect(
      fileMetadataSchema.safeParse({
        filename: "photo.jpg",
        content_type: "image/jpeg",
        size: 5 * 1024 * 1024 + 1,
      }).success,
    ).toBe(false);
  });

  it("accepts file exactly 5MB", () => {
    expect(
      fileMetadataSchema.safeParse({
        filename: "photo.png",
        content_type: "image/png",
        size: 5 * 1024 * 1024,
      }).success,
    ).toBe(true);
  });
});

describe("buyerRequestStatusSchema", () => {
  it("accepts all valid statuses", () => {
    for (const s of ["active", "paused", "fulfilled", "expired", "deleted"]) {
      expect(buyerRequestStatusSchema.safeParse(s).success).toBe(true);
    }
  });
});

describe("createBuyerRequestSchema", () => {
  const validInput = {
    category_id: "550e8400-e29b-41d4-a716-446655440000",
    title: "Looking for quality maize",
    description: "Need 50 bags of quality maize",
    quantity: 50,
    quantity_unit: "bags",
    minimum_budget: 50000,
    maximum_budget: 100000,
    county_id: "550e8400-e29b-41d4-a716-446655440001",
    locality: "Nairobi",
    expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  };

  it("accepts valid input", () => {
    expect(createBuyerRequestSchema.safeParse(validInput).success).toBe(true);
  });

  it("rejects when minimum_budget > maximum_budget", () => {
    expect(
      createBuyerRequestSchema.safeParse({
        ...validInput,
        minimum_budget: 150000,
        maximum_budget: 100000,
      }).success,
    ).toBe(false);
  });

  it("accepts when minimum_budget equals maximum_budget", () => {
    expect(
      createBuyerRequestSchema.safeParse({
        ...validInput,
        minimum_budget: 100000,
        maximum_budget: 100000,
      }).success,
    ).toBe(true);
  });

  it("rejects past expiry date", () => {
    expect(
      createBuyerRequestSchema.safeParse({
        ...validInput,
        expires_at: new Date(Date.now() - 1000).toISOString(),
      }).success,
    ).toBe(false);
  });

  it("rejects title shorter than 3 chars", () => {
    expect(createBuyerRequestSchema.safeParse({ ...validInput, title: "ab" }).success).toBe(false);
  });
});

describe("updateBuyerRequestSchema", () => {
  it("accepts partial update", () => {
    expect(updateBuyerRequestSchema.safeParse({ title: "Updated" }).success).toBe(true);
  });

  it("accepts optional expires_at without future check", () => {
    expect(
      updateBuyerRequestSchema.safeParse({
        expires_at: new Date(Date.now() - 1000).toISOString(),
      }).success,
    ).toBe(true);
  });
});

describe("searchParamsSchema", () => {
  it("defaults page to 1 and pageSize to 20", () => {
    const result = searchParamsSchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(1);
      expect(result.data.pageSize).toBe(20);
    }
  });

  it("coerces page from string", () => {
    const result = searchParamsSchema.safeParse({ page: "5" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(5);
    }
  });

  it("rejects pageSize > 50", () => {
    expect(searchParamsSchema.safeParse({ pageSize: 51 }).success).toBe(false);
  });

  it("coerces minPrice from string", () => {
    const result = searchParamsSchema.safeParse({ minPrice: "100" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.minPrice).toBe(100);
    }
  });

  it("rejects negative maxPrice", () => {
    expect(searchParamsSchema.safeParse({ maxPrice: -100 }).success).toBe(false);
  });

  it("defaults sort to recent", () => {
    const result = searchParamsSchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.sort).toBe("recent");
    }
  });
});

describe("parseDarajaCallback", () => {
  it("parses successful callback with Body envelope (real Daraja format)", () => {
    const raw = {
      Body: {
        stkCallback: {
          MerchantRequestID: "12345",
          CheckoutRequestID: "67890",
          ResultCode: 0,
          ResultDesc: "The service request is processed successfully.",
          CallbackMetadata: {
            Item: [
              { Name: "Amount", Value: 1500 },
              { Name: "MpesaReceiptNumber", Value: "ABC123XYZ" },
              { Name: "TransactionDate", Value: 20231213153045 },
              { Name: "PhoneNumber", Value: 254712345678 },
            ],
          },
        },
      },
    };

    const result = parseDarajaCallback(raw);
    expect(result.checkoutRequestId).toBe("67890");
    expect(result.merchantRequestId).toBe("12345");
    expect(result.resultCode).toBe(0);
    expect(result.isSuccess).toBe(true);
    expect(result.amount).toBe(1500);
    expect(result.mpesaReceiptNumber).toBe("ABC123XYZ");
    expect(result.phoneNumber).toBe("254712345678");
  });

  it("parses successful callback without Body envelope (backward compat)", () => {
    const raw = {
      stkCallback: {
        MerchantRequestID: "12345",
        CheckoutRequestID: "67890",
        ResultCode: 0,
        ResultDesc: "The service request is processed successfully.",
        CallbackMetadata: {
          Item: [
            { Name: "Amount", Value: 90 },
            { Name: "MpesaReceiptNumber", Value: "ULKMZ6THYC" },
            { Name: "TransactionDate", Value: 20261220121845 },
            { Name: "PhoneNumber", Value: 254708374149 },
          ],
        },
      },
    };

    const result = parseDarajaCallback(raw);
    expect(result.checkoutRequestId).toBe("67890");
    expect(result.isSuccess).toBe(true);
    expect(result.amount).toBe(90);
    expect(result.mpesaReceiptNumber).toBe("ULKMZ6THYC");
  });

  it("parses callback with missing Value in CallbackMetadata (real Daraja format)", () => {
    const raw = {
      Body: {
        stkCallback: {
          MerchantRequestID: "12345",
          CheckoutRequestID: "67890",
          ResultCode: 0,
          ResultDesc: "The service request is processed successfully.",
          CallbackMetadata: {
            Item: [
              { Name: "Amount", Value: 90 },
              { Name: "MpesaReceiptNumber", Value: "ULKMZ6THYC" },
              { Name: "TransactionDate", Value: 20261220121845 },
              { Name: "PhoneNumber", Value: 254708374149 },
              { Name: "Balance" },
              { Name: "TransactionPartyA", Value: 254708374149 },
            ],
          },
        },
      },
    };

    const result = parseDarajaCallback(raw);
    expect(result.checkoutRequestId).toBe("67890");
    expect(result.isSuccess).toBe(true);
    expect(result.amount).toBe(90);
    expect(result.mpesaReceiptNumber).toBe("ULKMZ6THYC");
  });

  it("parses failed callback with Body envelope (non-zero ResultCode)", () => {
    const raw = {
      Body: {
        stkCallback: {
          MerchantRequestID: "12345",
          CheckoutRequestID: "67890",
          ResultCode: 1032,
          ResultDesc: "Request cancelled by user",
        },
      },
    };

    const result = parseDarajaCallback(raw);
    expect(result.isSuccess).toBe(false);
    expect(result.resultCode).toBe(1032);
    expect(result.amount).toBeNull();
    expect(result.mpesaReceiptNumber).toBeNull();
  });
});

describe("validateAttributesAgainstCategory", () => {
  const categoryAttrs: CategoryAttribute[] = [
    {
      id: "attr-variety",
      category_id: "cat-grains",
      attribute_key: "variety",
      attribute_name: "Variety",
      data_type: "text",
      is_required: true,
      is_filterable: false,
      options: null,
      sort_order: 0,
    },
    {
      id: "attr-moisture",
      category_id: "cat-grains",
      attribute_key: "moisture_content",
      attribute_name: "Moisture Content",
      data_type: "number",
      is_required: false,
      is_filterable: true,
      options: null,
      sort_order: 1,
    },
    {
      id: "attr-organic",
      category_id: "cat-grains",
      attribute_key: "organic",
      attribute_name: "Organic",
      data_type: "boolean",
      is_required: false,
      is_filterable: true,
      options: null,
      sort_order: 2,
    },
    {
      id: "attr-grade",
      category_id: "cat-grains",
      attribute_key: "grade",
      attribute_name: "Grade",
      data_type: "select",
      is_required: false,
      is_filterable: true,
      options: ["A", "B", "C"],
      sort_order: 3,
    },
  ];

  it("validates correct attributes", () => {
    const result = validateAttributesAgainstCategory(
      { variety: "Hybrid 614", moisture_content: 12.5, organic: true, grade: "A" },
      categoryAttrs,
    );
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it("reports missing required attribute", () => {
    const result = validateAttributesAgainstCategory(
      { moisture_content: 12.5 },
      categoryAttrs,
    );
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Variety is required");
  });

  it("reports wrong type for number attribute", () => {
    const result = validateAttributesAgainstCategory(
      { variety: "Hybrid", moisture_content: "twelve" },
      categoryAttrs,
    );
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Moisture Content must be a number");
  });

  it("reports invalid select option", () => {
    const result = validateAttributesAgainstCategory(
      { variety: "Hybrid", grade: "Z" },
      categoryAttrs,
    );
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("Grade must be one of:");
  });

  it("reports unknown attributes", () => {
    const result = validateAttributesAgainstCategory(
      { variety: "Hybrid", unknown_field: "value" },
      categoryAttrs,
    );
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Unknown attribute: unknown_field");
  });
});