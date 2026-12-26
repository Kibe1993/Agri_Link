import { validateRedirectUrl, ALLOWED_REDIRECT_PREFIXES } from "@/lib/auth/redirect-allow-list";

describe("redirect-allow-list", () => {
  describe("ALLOWED_REDIRECT_PREFIXES", () => {
    it("includes the mobile route groups", () => {
      expect(ALLOWED_REDIRECT_PREFIXES).toContain("/(tabs)");
      expect(ALLOWED_REDIRECT_PREFIXES).toContain("/onboarding");
      expect(ALLOWED_REDIRECT_PREFIXES).toContain("/create");
      expect(ALLOWED_REDIRECT_PREFIXES).toContain("/profile");
      expect(ALLOWED_REDIRECT_PREFIXES).toContain("/listings");
      expect(ALLOWED_REDIRECT_PREFIXES).toContain("/listing");
      expect(ALLOWED_REDIRECT_PREFIXES).toContain("/category");
      expect(ALLOWED_REDIRECT_PREFIXES).toContain("/search");
    });
  });

  describe("validateRedirectUrl", () => {
    it("returns the default for undefined", () => {
      expect(validateRedirectUrl(undefined)).toBe("/(tabs)");
    });

    it("returns the default for null", () => {
      expect(validateRedirectUrl(null)).toBe("/(tabs)");
    });

    it("returns the default for empty string", () => {
      expect(validateRedirectUrl("")).toBe("/(tabs)");
    });

    it("returns the default for a non-slash-prefixed external URL", () => {
      expect(validateRedirectUrl("https://evil.com")).toBe("/(tabs)");
    });

    it("returns the default for a protocol-relative URL", () => {
      expect(validateRedirectUrl("//evil.com")).toBe("/(tabs)");
    });

    it("returns the default for a scheme-bearing URL", () => {
      expect(validateRedirectUrl("/redirect://evil.com")).toBe("/(tabs)");
    });

    it("returns the default for an internal path not in the allow-list", () => {
      expect(validateRedirectUrl("/admin")).toBe("/(tabs)");
    });

    it("returns the default for a bare root with no prefix match", () => {
      expect(validateRedirectUrl("/")).toBe("/(tabs)");
    });

    it("preserves a valid /profile/edit path", () => {
      expect(validateRedirectUrl("/profile/edit")).toBe("/profile/edit");
    });

    it("preserves a valid /onboarding path", () => {
      expect(validateRedirectUrl("/onboarding")).toBe("/onboarding");
    });

    it("preserves a valid /create path", () => {
      expect(validateRedirectUrl("/create")).toBe("/create");
    });

    it("preserves the /(tabs) home", () => {
      expect(validateRedirectUrl("/(tabs)")).toBe("/(tabs)");
    });

    it("preserves a /listing/123 path", () => {
      expect(validateRedirectUrl("/listing/123")).toBe("/listing/123");
    });

    it("preserves a /listings path", () => {
      expect(validateRedirectUrl("/listings")).toBe("/listings");
    });

    it("preserves a /category/produce path", () => {
      expect(validateRedirectUrl("/category/produce")).toBe("/category/produce");
    });

    it("preserves a /search path", () => {
      expect(validateRedirectUrl("/search")).toBe("/search");
    });

    it("decodes an encoded valid path before validating", () => {
      const encoded = encodeURIComponent("/profile/edit");
      expect(validateRedirectUrl(encoded)).toBe("/profile/edit");
    });

    it("rejects an encoded external URL", () => {
      const encoded = encodeURIComponent("https://evil.com");
      expect(validateRedirectUrl(encoded)).toBe("/(tabs)");
    });

    it("rejects a malformed URI sequence", () => {
      expect(validateRedirectUrl("%")).toBe("/(tabs)");
    });

    it("rejects a path that smuggles a scheme after an allowed prefix", () => {
      expect(validateRedirectUrl("/profile/://evil.com")).toBe("/(tabs)");
    });
  });
});