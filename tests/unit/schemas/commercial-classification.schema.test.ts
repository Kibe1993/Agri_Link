import { describe, it, expect } from "vitest";
import { classificationPreviewSchema, reclassifySchema } from "@/schemas/commercial-classification.schema";

describe("classificationPreviewSchema — validation", () => {
  it("accepts minimal valid preview (category_id + activity)", () => {
    const result = classificationPreviewSchema.safeParse({
      category_id: "123e4567-e89b-12d3-a456-426614174000",
      activity: "sell_produce",
    });
    expect(result.success).toBe(true);
  });

  it("accepts full preview with title, description, price", () => {
    const result = classificationPreviewSchema.safeParse({
      category_id: "123e4567-e89b-12d3-a456-426614174000",
      activity: "advertise_inputs",
      title: "NPK fertiliser 50kg",
      description: "Compound fertiliser for top-dressing",
      price: 3500,
    });
    expect(result.success).toBe(true);
  });

  it("rejects invalid UUID for category_id", () => {
    const result = classificationPreviewSchema.safeParse({
      category_id: "not-a-uuid",
      activity: "sell_produce",
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid activity", () => {
    const result = classificationPreviewSchema.safeParse({
      category_id: "123e4567-e89b-12d3-a456-426614174000",
      activity: "invalid",
    });
    expect(result.success).toBe(false);
  });

  it("rejects title over 200 chars", () => {
    const result = classificationPreviewSchema.safeParse({
      category_id: "123e4567-e89b-12d3-a456-426614174000",
      activity: "sell_produce",
      title: "a".repeat(201),
    });
    expect(result.success).toBe(false);
  });

  it("rejects negative price", () => {
    const result = classificationPreviewSchema.safeParse({
      category_id: "123e4567-e89b-12d3-a456-426614174000",
      activity: "sell_produce",
      price: -1,
    });
    expect(result.success).toBe(false);
  });
});

describe("reclassifySchema — validation", () => {
  it("accepts valid reclassify input", () => {
    const result = reclassifySchema.safeParse({
      category_id: "123e4567-e89b-12d3-a456-426614174000",
      activity: "sell_produce",
      title: "Updated maize listing",
    });
    expect(result.success).toBe(true);
  });

  it("accepts reclassify with description", () => {
    const result = reclassifySchema.safeParse({
      category_id: "123e4567-e89b-12d3-a456-426614174000",
      activity: "sell_produce",
      title: "Updated maize listing",
      description: "Grade A maize, freshly harvested",
    });
    expect(result.success).toBe(true);
  });

  it("rejects title under 3 chars", () => {
    const result = reclassifySchema.safeParse({
      category_id: "123e4567-e89b-12d3-a456-426614174000",
      activity: "sell_produce",
      title: "ab",
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid UUID for category_id", () => {
    const result = reclassifySchema.safeParse({
      category_id: "not-a-uuid",
      activity: "sell_produce",
      title: "Valid title",
    });
    expect(result.success).toBe(false);
  });

  it("rejects description over 5000 chars", () => {
    const result = reclassifySchema.safeParse({
      category_id: "123e4567-e89b-12d3-a456-426614174000",
      activity: "sell_produce",
      title: "Valid title",
      description: "a".repeat(5001),
    });
    expect(result.success).toBe(false);
  });
});