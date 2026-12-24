import { parseDeepLink } from "@/lib/device/deep-linking";

describe("deep-linking", () => {
  describe("parseDeepLink", () => {
    it("parses listing deep link", () => {
      const result = parseDeepLink("agrilink://listing/abc-123");
      expect(result).not.toBeNull();
      expect(result?.route).toBe("/listing/abc-123");
    });

    it("parses listing deep link with query params", () => {
      const result = parseDeepLink("agrilink://listing/abc-123?tab=comments");
      expect(result).not.toBeNull();
      expect(result?.route).toBe("/listing/abc-123");
      expect(result?.params.tab).toBe("comments");
    });

    it("parses profile deep link", () => {
      const result = parseDeepLink("agrilink://profile/johndoe");
      expect(result).not.toBeNull();
      expect(result?.route).toBe("/profile/johndoe");
    });

    it("parses notifications deep link", () => {
      const result = parseDeepLink("agrilink://notifications");
      expect(result).not.toBeNull();
      expect(result?.route).toBe("/(tabs)/notifications");
    });

    it("parses create deep link", () => {
      const result = parseDeepLink("agrilink://create");
      expect(result).not.toBeNull();
      expect(result?.route).toBe("/(tabs)/create");
    });

    it("returns null for unknown path", () => {
      const result = parseDeepLink("agrilink://unknown/path");
      expect(result).toBeNull();
    });

    it("returns null for invalid URL", () => {
      const result = parseDeepLink("not-a-url");
      expect(result).toBeNull();
    });

    it("handles array query params by taking first value", () => {
      const result = parseDeepLink("agrilink://listing/abc?tab=comments&tab=reactions");
      expect(result).not.toBeNull();
      expect(result?.params.tab).toBe("comments");
    });
  });
});