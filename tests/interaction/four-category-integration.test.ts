import { describe, it, expect, vi } from "vitest";

vi.mock("@/lib/supabase/public", () => ({
  getSupabasePublic: vi.fn(),
}));

import { getSupabasePublic } from "@/lib/supabase/public";
import { resolveVisibleOfferingOwner, offeringUrlPath } from "@/services/offering-visibility.service";
import {
  TARGET_CATEGORY_MAP,
  OFFERING_CATEGORY_MAP,
  type OfferingCategory,
  type OfferingTargetRef,
} from "@/types/interaction.types";

const ALL_CATEGORIES: OfferingCategory[] = ["listings", "services", "institutions"];

describe("four category integration — interaction section coverage", () => {
  describe("category mappings are complete and bidirectional", () => {
    it("TARGET_CATEGORY_MAP covers all four marketplace categories", () => {
      expect(TARGET_CATEGORY_MAP.listings).toBe("listing");
      expect(TARGET_CATEGORY_MAP.services).toBe("service_offering");
      expect(TARGET_CATEGORY_MAP.institutions).toBe("institutional_offering");
    });

    it("OFFERING_CATEGORY_MAP is the inverse of TARGET_CATEGORY_MAP", () => {
      for (const cat of ALL_CATEGORIES) {
        const target = TARGET_CATEGORY_MAP[cat];
        expect(OFFERING_CATEGORY_MAP[target]).toBe(cat);
      }
    });

    it("all three offering categories are represented", () => {
      expect(ALL_CATEGORIES).toHaveLength(3);
      expect(ALL_CATEGORIES).toContain("listings");
      expect(ALL_CATEGORIES).toContain("services");
      expect(ALL_CATEGORIES).toContain("institutions");
    });
  });

  describe("offeringUrlPath dispatches correctly per category", () => {
    it("listings → /listings/{offeringId}", () => {
      const ref: OfferingTargetRef = { category: "listings", offeringId: "abc-123" };
      expect(offeringUrlPath(ref)).toBe("/listings/abc-123");
    });

    it("services → /services/{offeringId}", () => {
      const ref: OfferingTargetRef = { category: "services", offeringId: "svc-456" };
      expect(offeringUrlPath(ref)).toBe("/services/svc-456");
    });

    it("institutions → /institutions/{offeringId}", () => {
      const ref: OfferingTargetRef = { category: "institutions", offeringId: "inst-789" };
      expect(offeringUrlPath(ref)).toBe("/institutions/inst-789");
    });
  });

  describe("resolveVisibleOfferingOwner queries the correct table per category", () => {
    function mockSupabaseFrom(tableCaptured: ReturnType<typeof vi.fn>) {
      const fromFn = vi.fn((table: string) => {
        tableCaptured(table);
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              maybeSingle: vi.fn().mockResolvedValue({ data: null }),
            })),
          })),
        };
      });
      vi.mocked(getSupabasePublic).mockResolvedValue({ from: fromFn } as never);
      return fromFn;
    }

    it("listings queries the 'listing' table", async () => {
      const captured = vi.fn();
      mockSupabaseFrom(captured);
      await resolveVisibleOfferingOwner({ category: "listings", offeringId: "l-1" });
      expect(captured).toHaveBeenCalledWith("listing");
    });

    it("services queries the 'service_offering' table", async () => {
      const captured = vi.fn();
      mockSupabaseFrom(captured);
      await resolveVisibleOfferingOwner({ category: "services", offeringId: "s-1" });
      expect(captured).toHaveBeenCalledWith("service_offering");
    });

    it("institutions queries the 'institutional_offering' table", async () => {
      const captured = vi.fn();
      mockSupabaseFrom(captured);
      await resolveVisibleOfferingOwner({ category: "institutions", offeringId: "i-1" });
      expect(captured).toHaveBeenCalledWith("institutional_offering");
    });
  });

  describe("no category is deferred", () => {
    it("all three offering categories have mappings (Produce+Products share 'listings')", () => {
      const mappedCategories = Object.keys(TARGET_CATEGORY_MAP) as OfferingCategory[];
      expect(mappedCategories).toEqual(
        expect.arrayContaining(["listings", "services", "institutions"]),
      );
    });

    it("Produce and Products both use the 'listings' category (unified listing table)", () => {
      const produceRef: OfferingTargetRef = { category: "listings", offeringId: "produce-1" };
      const productsRef: OfferingTargetRef = { category: "listings", offeringId: "product-1" };

      expect(TARGET_CATEGORY_MAP[produceRef.category]).toBe("listing");
      expect(TARGET_CATEGORY_MAP[productsRef.category]).toBe("listing");
    });
  });
});