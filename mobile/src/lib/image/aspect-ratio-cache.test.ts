import { aspectRatioCache } from "@/lib/image/aspect-ratio-cache";

describe("aspect-ratio-cache", () => {
  beforeEach(() => {
    aspectRatioCache.clear();
  });

  describe("set + get", () => {
    it("stores width/height as the aspect ratio", () => {
      aspectRatioCache.set("https://example.com/img.jpg", 800, 600);
      expect(aspectRatioCache.get("https://example.com/img.jpg")).toBeCloseTo(1.3333, 3);
    });

    it("stores portrait aspect (h > w)", () => {
      aspectRatioCache.set("https://example.com/portrait.jpg", 600, 800);
      expect(aspectRatioCache.get("https://example.com/portrait.jpg")).toBeCloseTo(0.75, 3);
    });

    it("no-op on width=0", () => {
      aspectRatioCache.set("https://example.com/zero.jpg", 0, 600);
      expect(aspectRatioCache.get("https://example.com/zero.jpg")).toBeUndefined();
    });

    it("no-op on height=0", () => {
      aspectRatioCache.set("https://example.com/zero.jpg", 800, 0);
      expect(aspectRatioCache.get("https://example.com/zero.jpg")).toBeUndefined();
    });

    it("no-op on negative dims", () => {
      aspectRatioCache.set("https://example.com/neg.jpg", -100, 200);
      expect(aspectRatioCache.get("https://example.com/neg.jpg")).toBeUndefined();
    });

    it("does not overwrite a valid entry with a degenerate one", () => {
      aspectRatioCache.set("https://example.com/img.jpg", 800, 600);
      aspectRatioCache.set("https://example.com/img.jpg", 0, 0);
      expect(aspectRatioCache.get("https://example.com/img.jpg")).toBeCloseTo(1.3333, 3);
    });
  });

  describe("getHeight", () => {
    const bounds = { min: 220, max: 600, defaultAspect: 4 / 3 };

    it("cache miss → displayWidth / defaultAspect clamped", () => {
      const h = aspectRatioCache.getHeight("https://example.com/miss.jpg", 400, bounds);
      // 400 / (4/3) = 300
      expect(h).toBe(300);
    });

    it("cache hit → displayWidth / cachedAspect clamped", () => {
      aspectRatioCache.set("https://example.com/hit.jpg", 800, 600); // aspect 4/3
      const h = aspectRatioCache.getHeight("https://example.com/hit.jpg", 400, bounds);
      expect(h).toBe(300);
    });

    it("clamps to max for extreme panorama (very wide aspect)", () => {
      aspectRatioCache.set("https://example.com/pano.jpg", 4000, 600); // aspect ~6.67
      const h = aspectRatioCache.getHeight("https://example.com/pano.jpg", 400, bounds);
      // 400 / 6.67 ≈ 60, clamped to min 220
      expect(h).toBe(220);
    });

    it("clamps to min for extreme portrait (very tall aspect)", () => {
      aspectRatioCache.set("https://example.com/tall.jpg", 200, 2000); // aspect 0.1
      const h = aspectRatioCache.getHeight("https://example.com/tall.jpg", 400, bounds);
      // 400 / 0.1 = 4000, clamped to max 600
      expect(h).toBe(600);
    });

    it("portrait aspect → height > displayWidth", () => {
      aspectRatioCache.set("https://example.com/portrait.jpg", 600, 800); // aspect 0.75
      const h = aspectRatioCache.getHeight("https://example.com/portrait.jpg", 400, bounds);
      // 400 / 0.75 = 533.33
      expect(h).toBeGreaterThan(400);
    });

    it("landscape aspect → height < displayWidth", () => {
      aspectRatioCache.set("https://example.com/landscape.jpg", 1280, 720); // aspect ~1.78
      const h = aspectRatioCache.getHeight("https://example.com/landscape.jpg", 400, bounds);
      // 400 / 1.78 ≈ 225
      expect(h).toBeLessThan(400);
    });

    it("square aspect → height ≈ displayWidth", () => {
      aspectRatioCache.set("https://example.com/square.jpg", 500, 500); // aspect 1.0
      const h = aspectRatioCache.getHeight("https://example.com/square.jpg", 400, bounds);
      expect(h).toBe(400);
    });
  });

  describe("clear", () => {
    it("empties the cache", () => {
      aspectRatioCache.set("https://example.com/img.jpg", 800, 600);
      aspectRatioCache.clear();
      expect(aspectRatioCache.get("https://example.com/img.jpg")).toBeUndefined();
    });

    it("getHeight falls back to default after clear", () => {
      aspectRatioCache.set("https://example.com/img.jpg", 800, 600);
      aspectRatioCache.clear();
      const h = aspectRatioCache.getHeight("https://example.com/img.jpg", 400, {
        min: 100,
        max: 500,
        defaultAspect: 1,
      });
      expect(h).toBe(400); // 400 / 1 = 400
    });
  });
});