import { describe, it, expect } from "vitest";
import { detectMaterialChange } from "@/services/commercial-classification.service";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe("detectMaterialChange — material change detection", () => {
  const oldListing = {
    category_id: "cat-1",
    title: "Fresh maize for sale",
    description: "Grade A maize",
  };

  it("returns no material change when listings are identical", () => {
    const result = detectMaterialChange(oldListing, oldListing);
    expect(result.isMaterial).toBe(false);
    expect(result.changedFields).toEqual([]);
  });

  it("detects category_id change as material", () => {
    const result = detectMaterialChange(oldListing, {
      ...oldListing,
      category_id: "cat-2",
    });
    expect(result.isMaterial).toBe(true);
    expect(result.changedFields).toContain("category_id");
  });

  it("detects major title change (>30% Levenshtein distance)", () => {
    const result = detectMaterialChange(oldListing, {
      ...oldListing,
      title: "Completely different product name here",
    });
    expect(result.isMaterial).toBe(true);
    expect(result.changedFields).toContain("title");
  });

  it("does not flag minor title change (<=30% Levenshtein distance)", () => {
    const result = detectMaterialChange(oldListing, {
      ...oldListing,
      title: "Fresh maize for sale!", // 1 char added
    });
    expect(result.isMaterial).toBe(false);
  });

  it("detects major description change (>50% Levenshtein distance)", () => {
    const result = detectMaterialChange(oldListing, {
      ...oldListing,
      description: "Completely different and much longer description that exceeds threshold",
    });
    expect(result.isMaterial).toBe(true);
    expect(result.changedFields).toContain("description");
  });

  it("does not flag minor description change (<=50% Levenshtein distance)", () => {
    const result = detectMaterialChange(oldListing, {
      ...oldListing,
      description: "Grade A maize.", // 1 char added
    });
    expect(result.isMaterial).toBe(false);
  });

  it("handles null descriptions", () => {
    const result = detectMaterialChange(
      { ...oldListing, description: null },
      { ...oldListing, description: "Now has a description that is long enough to trigger" },
    );
    expect(result.isMaterial).toBe(true);
    expect(result.changedFields).toContain("description");
  });

  it("handles both null descriptions", () => {
    const result = detectMaterialChange(
      { ...oldListing, description: null },
      { ...oldListing, description: null },
    );
    expect(result.isMaterial).toBe(false);
  });

  it("detects multiple field changes", () => {
    const result = detectMaterialChange(oldListing, {
      category_id: "cat-2",
      title: "Completely different product name here",
      description: "Completely different and much longer description that exceeds threshold",
    });
    expect(result.isMaterial).toBe(true);
    expect(result.changedFields).toHaveLength(3);
    expect(result.changedFields).toContain("category_id");
    expect(result.changedFields).toContain("title");
    expect(result.changedFields).toContain("description");
  });

  it("handles empty strings", () => {
    const result = detectMaterialChange(
      { category_id: "cat-1", title: "", description: "" },
      { category_id: "cat-1", title: "", description: "" },
    );
    expect(result.isMaterial).toBe(false);
  });
});

describe.skipIf(!SUPABASE_AVAILABLE)(
  "classifyListing — DB-backed classification",
  () => {
    it("returns non-commercial for start_discussion activity", async () => {
      expect.fail("Not implemented — requires local Supabase with seeded category_bracket_mapping");
    });

    it("resolves bracket from category mapping for mapped category", async () => {
      expect.fail("Not implemented — requires local Supabase with seeded category_bracket_mapping");
    });

    it("returns unmapped source for category with no mapping", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "persistClassification — DB-backed persistence",
  () => {
    it("persists classification to listing row", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);