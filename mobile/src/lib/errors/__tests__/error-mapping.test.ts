import { mapError } from "@/lib/errors/error-mapping";
import type { ApiError } from "@/lib/api/types";

function makeError(code: string, message = "Original", statusCode = 400): ApiError {
  return { code, message, statusCode };
}

describe("error-mapping", () => {
  it("maps onboarding profile incomplete to redirect", () => {
    const result = mapError(makeError("ONBOARDING_PROFILE_INCOMPLETE"));
    expect(result.treatment).toBe("redirect");
    expect(result.redirect).toBe("/(onboarding)/profile");
    expect(result.message).toBe("Please complete your profile first");
  });

  it("maps onboarding listing incomplete to redirect", () => {
    const result = mapError(makeError("ONBOARDING_LISTING_INCOMPLETE"));
    expect(result.treatment).toBe("redirect");
    expect(result.redirect).toBe("/(onboarding)/first-listing");
  });

  it("maps validation.failed to inline", () => {
    const result = mapError(makeError("validation.failed"));
    expect(result.treatment).toBe("inline");
  });

  it("maps auth.unauthorized to sign-in redirect", () => {
    const result = mapError(makeError("auth.unauthorized"));
    expect(result.treatment).toBe("redirect");
    expect(result.redirect).toBe("/(auth)/sign-in");
  });

  it("maps publication.conditions.not.met to blocking", () => {
    const result = mapError(makeError("publication.conditions.not.met"));
    expect(result.treatment).toBe("blocking");
  });

  it("maps payment.failed to inline", () => {
    const result = mapError(makeError("payment.failed"));
    expect(result.treatment).toBe("inline");
    expect(result.message).toContain("Payment failed");
  });

  it("maps network to toast", () => {
    const result = mapError(makeError("network"));
    expect(result.treatment).toBe("toast");
  });

  it("maps unknown_error to toast", () => {
    const result = mapError(makeError("unknown_error"));
    expect(result.treatment).toBe("toast");
  });

  it("falls back to original message for unknown codes", () => {
    const result = mapError(makeError("some.unknown.code", "Custom message"));
    expect(result.message).toBe("Custom message");
    expect(result.treatment).toBe("toast");
  });
});