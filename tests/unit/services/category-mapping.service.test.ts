import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "category-mapping.service — resolveBracket",
  () => {
    it("resolves bracket for mapped category + activity", async () => {
      expect.fail("Not implemented — requires local Supabase with seeded category_bracket_mapping");
    });

    it("returns null for unmapped category", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("returns null for inactive mapping", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "category-mapping.service — listMappings",
  () => {
    it("returns only active mappings ordered by category_id", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "category-mapping.service — createCategoryMapping",
  () => {
    it("creates mapping and writes audit log", async () => {
      expect.fail("Not implemented — requires local Supabase + admin session");
    });

    it("throws AuthorizationError for non-admin session", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("throws on invalid input", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "category-mapping.service — updateCategoryMapping",
  () => {
    it("updates mapping and writes audit log", async () => {
      expect.fail("Not implemented — requires local Supabase + admin session");
    });

    it("throws AuthorizationError for non-admin session", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);