import { mapError } from "@/lib/errors/error-mapping";
import type { ApiError } from "@/lib/api/types";

function makeError(code: string, statusCode: number): ApiError {
  return { code, message: `Error ${code}`, statusCode };
}

describe("offline and error-state regression", () => {
  describe("error code to message mapping", () => {
    const cases: { code: string; statusCode: number; expectedTreatment: string }[] = [
      { code: "ONBOARDING_PROFILE_INCOMPLETE", statusCode: 403, expectedTreatment: "redirect" },
      { code: "ONBOARDING_LISTING_INCOMPLETE", statusCode: 403, expectedTreatment: "redirect" },
      { code: "validation.failed", statusCode: 422, expectedTreatment: "inline" },
      { code: "auth.unauthorized", statusCode: 401, expectedTreatment: "redirect" },
      { code: "search.failed", statusCode: 500, expectedTreatment: "inline" },
      { code: "publication.conditions.not.met", statusCode: 409, expectedTreatment: "blocking" },
      { code: "payment.failed", statusCode: 402, expectedTreatment: "inline" },
      { code: "network", statusCode: 0, expectedTreatment: "toast" },
      { code: "unknown_error", statusCode: 0, expectedTreatment: "toast" },
    ];

    for (const { code, statusCode, expectedTreatment } of cases) {
      it(`maps ${code} to ${expectedTreatment} treatment`, () => {
        const result = mapError(makeError(code, statusCode));
        expect(result.treatment).toBe(expectedTreatment);
        expect(result.message.length).toBeGreaterThan(0);
      });
    }
  });

  describe("offline scenarios", () => {
    it("network error maps to toast with connection message", () => {
      const result = mapError(makeError("network", 0));
      expect(result.treatment).toBe("toast");
      expect(result.message).toContain("Network");
      expect(result.message).toContain("connection");
    });

    it("unknown error maps to toast with generic message", () => {
      const result = mapError(makeError("unknown_error", 0));
      expect(result.treatment).toBe("toast");
      expect(result.message).toContain("wrong");
    });
  });

  describe("error treatment types", () => {
    it("inline errors have user-actionable messages", () => {
      const result = mapError(makeError("validation.failed", 422));
      expect(result.treatment).toBe("inline");
      expect(result.message).toContain("input");
    });

    it("redirect errors have a redirect target", () => {
      const result = mapError(makeError("auth.unauthorized", 401));
      expect(result.treatment).toBe("redirect");
      expect(result.redirect).toBeDefined();
    });

    it("blocking errors do not have a redirect", () => {
      const result = mapError(makeError("publication.conditions.not.met", 409));
      expect(result.treatment).toBe("blocking");
      expect(result.redirect).toBeUndefined();
    });
  });
});