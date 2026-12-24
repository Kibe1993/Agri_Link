import { isRetryableError, getRetryDelay, shouldRetry, generateIdempotencyKey, MAX_RETRIES, RETRY_BASE_DELAY_MS } from "@/lib/api/retry";
import type { AxiosError } from "axios";

function makeAxiosError(status?: number, code?: string): AxiosError {
  return {
    response: status ? { status, data: undefined, statusText: "", headers: {}, config: {} } : undefined,
    code,
    message: "",
    name: "AxiosError",
    config: {},
    isAxiosError: true,
    toJSON: () => ({}),
  } as unknown as AxiosError;
}

describe("retry", () => {
  describe("isRetryableError", () => {
    it("returns true for 5xx errors", () => {
      expect(isRetryableError(makeAxiosError(500))).toBe(true);
      expect(isRetryableError(makeAxiosError(502))).toBe(true);
      expect(isRetryableError(makeAxiosError(503))).toBe(true);
    });

    it("returns false for 4xx errors", () => {
      expect(isRetryableError(makeAxiosError(400))).toBe(false);
      expect(isRetryableError(makeAxiosError(401))).toBe(false);
      expect(isRetryableError(makeAxiosError(404))).toBe(false);
      expect(isRetryableError(makeAxiosError(422))).toBe(false);
    });

    it("returns true for ECONNABORTED", () => {
      expect(isRetryableError(makeAxiosError(undefined, "ECONNABORTED"))).toBe(true);
    });

    it("returns true for ETIMEDOUT", () => {
      expect(isRetryableError(makeAxiosError(undefined, "ETIMEDOUT"))).toBe(true);
    });

    it("returns true for ERR_NETWORK", () => {
      expect(isRetryableError(makeAxiosError(undefined, "ERR_NETWORK"))).toBe(true);
    });

    it("returns false for other codes", () => {
      expect(isRetryableError(makeAxiosError(undefined, "ERR_OTHER"))).toBe(false);
    });
  });

  describe("getRetryDelay", () => {
    it("returns base delay for retry 0", () => {
      expect(getRetryDelay(0)).toBe(RETRY_BASE_DELAY_MS);
    });

    it("returns exponential backoff", () => {
      expect(getRetryDelay(0)).toBe(500);
      expect(getRetryDelay(1)).toBe(1000);
      expect(getRetryDelay(2)).toBe(2000);
      expect(getRetryDelay(3)).toBe(4000);
    });
  });

  describe("shouldRetry", () => {
    it("returns true when retryable and under max", () => {
      expect(shouldRetry(makeAxiosError(500), 0)).toBe(true);
      expect(shouldRetry(makeAxiosError(503), 2)).toBe(true);
    });

    it("returns false when at max retries", () => {
      expect(shouldRetry(makeAxiosError(500), MAX_RETRIES)).toBe(false);
    });

    it("returns false when not retryable", () => {
      expect(shouldRetry(makeAxiosError(400), 0)).toBe(false);
    });
  });

  describe("generateIdempotencyKey", () => {
    it("returns a non-empty string", () => {
      const key = generateIdempotencyKey();
      expect(typeof key).toBe("string");
      expect(key.length).toBeGreaterThan(0);
    });

    it("returns unique keys", () => {
      const keys = new Set<string>();
      for (let i = 0; i < 100; i++) {
        keys.add(generateIdempotencyKey());
      }
      expect(keys.size).toBe(100);
    });
  });
});