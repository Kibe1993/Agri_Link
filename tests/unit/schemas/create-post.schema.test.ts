import { describe, it, expect } from "vitest";
import { createPostSchema } from "@/schemas/create-post.schema";

describe("createPostSchema — validation", () => {
  it("accepts minimal valid post (activity, title, category_id, price)", () => {
    const result = createPostSchema.safeParse({
      activity: "sell_produce",
      title: "Fresh maize for sale",
      category_id: "123e4567-e89b-12d3-a456-426614174000",
      price: 500,
    });
    expect(result.success).toBe(true);
  });

  it("accepts full post with all fields", () => {
    const result = createPostSchema.safeParse({
      activity: "sell_livestock",
      title: "Healthy dairy cow",
      category_id: "123e4567-e89b-12d3-a456-426614174000",
      description: "5-year old Friesian, good milk producer",
      price: 85000,
      price_unit: "KES per head",
      quantity_available: 1,
      quantity_unit: "head",
      condition: "used",
      location_id: "223e4567-e89b-12d3-a456-426614174000",
      locality: "Eldoret",
      images: ["https://example.com/cow1.jpg"],
      contact_preferences: { phone: true, email: false },
    });
    expect(result.success).toBe(true);
  });

  it("rejects title under 3 chars", () => {
    const result = createPostSchema.safeParse({
      activity: "sell_produce",
      title: "ab",
      category_id: "123e4567-e89b-12d3-a456-426614174000",
      price: 100,
    });
    expect(result.success).toBe(false);
  });

  it("rejects title over 200 chars", () => {
    const result = createPostSchema.safeParse({
      activity: "sell_produce",
      title: "a".repeat(201),
      category_id: "123e4567-e89b-12d3-a456-426614174000",
      price: 100,
    });
    expect(result.success).toBe(false);
  });

  it("rejects negative price", () => {
    const result = createPostSchema.safeParse({
      activity: "sell_produce",
      title: "Valid title",
      category_id: "123e4567-e89b-12d3-a456-426614174000",
      price: -1,
    });
    expect(result.success).toBe(false);
  });

  it("rejects price over 100000000", () => {
    const result = createPostSchema.safeParse({
      activity: "sell_produce",
      title: "Valid title",
      category_id: "123e4567-e89b-12d3-a456-426614174000",
      price: 100000001,
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid activity", () => {
    const result = createPostSchema.safeParse({
      activity: "invalid_activity",
      title: "Valid title",
      category_id: "123e4567-e89b-12d3-a456-426614174000",
      price: 100,
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid UUID for category_id", () => {
    const result = createPostSchema.safeParse({
      activity: "sell_produce",
      title: "Valid title",
      category_id: "not-a-uuid",
      price: 100,
    });
    expect(result.success).toBe(false);
  });

  it("rejects more than 10 images", () => {
    const result = createPostSchema.safeParse({
      activity: "sell_produce",
      title: "Valid title",
      category_id: "123e4567-e89b-12d3-a456-426614174000",
      price: 100,
      images: Array(11).fill("https://example.com/img.jpg"),
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid URL in images", () => {
    const result = createPostSchema.safeParse({
      activity: "sell_produce",
      title: "Valid title",
      category_id: "123e4567-e89b-12d3-a456-426614174000",
      price: 100,
      images: ["not-a-url"],
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid condition enum", () => {
    const result = createPostSchema.safeParse({
      activity: "advertise_equipment",
      title: "Tractor for sale",
      category_id: "123e4567-e89b-12d3-a456-426614174000",
      price: 500000,
      condition: "broken",
    });
    expect(result.success).toBe(false);
  });
});