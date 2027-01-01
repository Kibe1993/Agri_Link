import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import {
  createListingSchema,
  updateListingSchema,
  listingConditionSchema,
  contactPreferencesSchema,
  postingActivitySchema,
} from "@listing-shared/index";

const REPO_ROOT = path.resolve(__dirname, "..", "..");

/**
 * Schema-drift test — the regression guard that ensures the shared canonical
 * schema remains the single source of truth and that client schema files are
 * thin re-export shims (no local `z.object(` definitions).
 *
 * In Phase 1 this passes trivially (canonical contract only; clients not yet
 * converted). After Phase 3/4 the client-shim assertions activate automatically
 * — a client file that imports from @listing-shared must NOT contain z.object(.
 */
describe("schema-drift: canonical listing schema contract", () => {
  describe("canonical schema shape (§6.1)", () => {
    it("createListingSchema accepts a valid canonical payload", () => {
      const result = createListingSchema.safeParse({
        activity: "sell_produce",
        title: "Grade A tomatoes",
        category_id: "550e8400-e29b-41d4-a716-446655440000",
        description: "Fresh tomatoes",
        price: 500,
        price_type: "fixed",
        condition: "new",
        location_id: "550e8400-e29b-41d4-a716-446655440001",
        locality: "550e8400-e29b-41d4-a716-446655440002",
        images: ["https://example.com/img.jpg"],
        attributes: { type_specific: { harvest_date: "2026-01-01" } },
        contact_preferences: { telephone: true, whatsapp: false },
      });
      expect(result.success).toBe(true);
    });

    it("rejects payload without activity (T5.2: activity is required)", () => {
      const result = createListingSchema.safeParse({
        title: "Test",
        category_id: "550e8400-e29b-41d4-a716-446655440000",
        price: 100,
        price_type: "fixed",
      });
      expect(result.success).toBe(false);
    });

    it("rejects fixed price_type with zero price (D4)", () => {
      const result = createListingSchema.safeParse({
        activity: "sell_produce",
        title: "Test",
        category_id: "550e8400-e29b-41d4-a716-446655440000",
        price: 0,
        price_type: "fixed",
      });
      expect(result.success).toBe(false);
    });

    it("rejects quote price_type for non-service activity (quote-activity gate)", () => {
      const result = createListingSchema.safeParse({
        activity: "sell_produce",
        title: "Test",
        category_id: "550e8400-e29b-41d4-a716-446655440000",
        price_type: "quote",
      });
      expect(result.success).toBe(false);
    });

    it("accepts quote price_type for offer_service", () => {
      const result = createListingSchema.safeParse({
        activity: "offer_service",
        title: "Tractor hire",
        category_id: "550e8400-e29b-41d4-a716-446655440000",
        price_type: "quote",
      });
      expect(result.success).toBe(true);
    });

    it("treats category_id empty string as absent (D16/D11)", () => {
      // "" should be treated as absent → falls into "no category" → rejected
      const result = createListingSchema.safeParse({
        activity: "sell_produce",
        title: "Test",
        category_id: "",
        price: 100,
        price_type: "fixed",
      });
      expect(result.success).toBe(false);
    });

    it("accepts custom_category when category_id is empty string (D16)", () => {
      const result = createListingSchema.safeParse({
        activity: "sell_produce",
        title: "Test",
        category_id: "",
        custom_category: "Rare heirloom",
        price: 100,
        price_type: "fixed",
      });
      expect(result.success).toBe(true);
    });

    it("locality accepts a UUID (D7 fix: not max(200))", () => {
      const result = createListingSchema.safeParse({
        activity: "sell_produce",
        title: "Test",
        category_id: "550e8400-e29b-41d4-a716-446655440000",
        locality: "550e8400-e29b-41d4-a716-446655440003",
        price: 100,
        price_type: "fixed",
      });
      expect(result.success).toBe(true);
    });

    it("locality rejects a non-UUID string (D7: .uuid() enforced)", () => {
      const result = createListingSchema.safeParse({
        activity: "sell_produce",
        title: "Test",
        category_id: "550e8400-e29b-41d4-a716-446655440000",
        locality: "just a place name",
        price: 100,
        price_type: "fixed",
      });
      expect(result.success).toBe(false);
    });

    it("has no prohibited fields in schema shape (§6.2)", () => {
      // posting_activity, status, media_uris, id, slug, created_at, seller_profile_id
      // must NOT be in the create schema shape.
      const shape = createListingSchema.shape as Record<string, unknown>;
      const prohibited = [
        "posting_activity",
        "status",
        "media_uris",
        "id",
        "slug",
        "created_at",
        "seller_profile_id",
      ];
      for (const field of prohibited) {
        expect(shape).not.toHaveProperty(field);
      }
    });

    it("postingActivitySchema has exactly 7 values", () => {
      const values = postingActivitySchema.options;
      expect(values).toHaveLength(7);
      expect(values).toContain("sell_produce");
      expect(values).toContain("other");
    });

    it("listingConditionSchema has exactly 4 values", () => {
      expect(listingConditionSchema.options).toHaveLength(4);
    });

    it("updateListingSchema is a partial (activity not present)", () => {
      const shape = updateListingSchema.shape as Record<string, unknown>;
      expect(shape).not.toHaveProperty("activity");
      expect(shape).toHaveProperty("title");
    });
  });

  describe("client schema shim invariant (active after Phase 3/4)", () => {
    /**
     * For each client schema file: if it imports from @listing-shared, it must
     * NOT locally define the create/update schema names (it must re-export them).
     * Other z.object() calls for unrelated schemas (status, fileMetadata) are fine.
     * Files that don't yet import from @listing-shared are skipped (not yet converted).
     */
    const clientSchemaChecks: { file: string; forbidden: string[] }[] = [
      {
        file: "src/schemas/listing.schema.ts",
        forbidden: ["createDraftSchema\\s*=\\s*z\\.object", "updateListingSchema\\s*=\\s*z\\.object"],
      },
      {
        file: "src/schemas/create-post.schema.ts",
        forbidden: ["createPostSchema\\s*=\\s*z\\.object", "createListingSchema\\s*=\\s*z\\.object"],
      },
      {
        file: "mobile/src/schemas/listing.schema.ts",
        forbidden: ["createDraftSchema\\s*=\\s*z\\.object", "updateListingSchema\\s*=\\s*z\\.object"],
      },
      {
        file: "mobile/src/schemas/create-listing.schema.ts",
        forbidden: ["wizardFormSchema\\s*=\\s*z\\.object", "createListingSchema\\s*=\\s*z\\.object"],
      },
    ];

    for (const { file: relPath, forbidden } of clientSchemaChecks) {
      it(`${relPath}: if shim, does not locally define create/update schemas`, () => {
        const fullPath = path.resolve(REPO_ROOT, relPath);
        if (!existsSync(fullPath)) {
          return; // file may not exist yet in all phases
        }
        const content = readFileSync(fullPath, "utf-8");
        const isShim = content.includes("@listing-shared");
        if (!isShim) {
          // Not yet converted to a shim — skip (Phase 1/2).
          return;
        }
        // Is a shim — must not define create/update schemas locally.
        for (const pattern of forbidden) {
          expect(content).not.toMatch(new RegExp(pattern));
        }
      });
    }
  });
});