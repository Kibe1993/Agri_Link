import { normaliseError, ok, fail } from "@/lib/api/api-client";
import type { ApiError } from "@/lib/api/types";

describe("api-client helpers", () => {
  describe("ok", () => {
    it("wraps data in a success result", () => {
      const result = ok({ id: "123" });
      expect(result.ok).toBe(true);
      expect(result.data).toEqual({ id: "123" });
      expect(result.error).toBeNull();
    });

    it("wraps null data in a success result", () => {
      const result = ok(null);
      expect(result.ok).toBe(true);
      expect(result.data).toBeNull();
    });
  });

  describe("fail", () => {
    it("wraps error in a failure result", () => {
      const error: ApiError = { code: "test", message: "failed", statusCode: 500 };
      const result = fail<string>(error);
      expect(result.ok).toBe(false);
      expect(result.data).toBeNull();
      expect(result.error).toEqual(error);
    });
  });

  describe("normaliseError", () => {
    it("extracts error from axios response with data", () => {
      const error = {
        response: {
          status: 422,
          data: { error: "Invalid input", code: "validation.failed", details: { field: "title" } },
        },
        message: "Request failed",
      };
      const result = normaliseError(error);
      expect(result.code).toBe("validation.failed");
      expect(result.message).toBe("Invalid input");
      expect(result.statusCode).toBe(422);
      expect(result.details).toEqual({ field: "title" });
    });

    it("falls back to http.status code when data has no code", () => {
      const error = {
        response: { status: 500, data: {} },
        message: "Server error",
      };
      const result = normaliseError(error);
      expect(result.code).toBe("http.500");
      expect(result.statusCode).toBe(500);
    });

    it("falls back to axios message when data has no error", () => {
      const error = {
        response: { status: 404, data: {} },
        message: "Not found",
      };
      const result = normaliseError(error);
      expect(result.message).toBe("Not found");
    });

    it("handles network errors without response", () => {
      const error = { message: "Network Error" };
      const result = normaliseError(error);
      expect(result.code).toBe("network");
      expect(result.message).toBe("Network Error");
      expect(result.statusCode).toBe(0);
    });

    it("handles unknown error shapes", () => {
      const result = normaliseError("something weird");
      expect(result.code).toBe("unknown_error");
      expect(result.statusCode).toBe(0);
    });

    it("handles null error", () => {
      const result = normaliseError(null);
      expect(result.code).toBe("unknown_error");
    });
  });
});