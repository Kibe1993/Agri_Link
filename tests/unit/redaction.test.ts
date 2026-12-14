import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("@sentry/nextjs", () => ({
  captureException: vi.fn(),
  captureMessage: vi.fn(),
}));

import * as Sentry from "@sentry/nextjs";
import { log, logError, logWarning, logInfo, logDebug } from "@/lib/logger";

describe("logger redaction", () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;
  let consoleWarnSpy: ReturnType<typeof vi.spyOn>;
  let consoleLogSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    consoleWarnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    consoleLogSpy = vi.spyOn(console, "log").mockImplementation(() => undefined);
    vi.clearAllMocks();
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    consoleWarnSpy.mockRestore();
    consoleLogSpy.mockRestore();
  });

  function getLoggedData(spy: ReturnType<typeof vi.spyOn>): Record<string, unknown> {
    const call = spy.mock.calls[0];
    if (!call) return {};
    const parsed = JSON.parse(call[0] as string);
    return parsed.data as Record<string, unknown>;
  }

  describe("sensitive key redaction", () => {
    const sensitiveKeys = [
      "phone",
      "phone_number",
      "phoneNumber",
      "telephone",
      "Password",
      "password",
      "secret",
      "api_key",
      "API_KEY",
      "token",
      "access_token",
      "mpesa_code",

      "checkout_request_id",
      "account_reference",
      "authorization",
    ];

    it.each(sensitiveKeys)("redacts key '%s' to [REDACTED]", (key) => {
      logInfo("test.event", { [key]: "sensitive-value" });
      expect(getLoggedData(consoleLogSpy)[key]).toBe("[REDACTED]");
    });
  });

  it("does not redact non-sensitive keys", () => {
    logInfo("test.event", { listing_id: "abc-123", price: 1500, status: "active" });
    const data = getLoggedData(consoleLogSpy);
    expect(data.listing_id).toBe("abc-123");
    expect(data.price).toBe(1500);
    expect(data.status).toBe("active");
  });

  it("redacts nested object sensitive keys", () => {
    logInfo("test.event", {
      user: { name: "John", phone: "0712345678" },
      payment: { amount: 100, mpesa_code: "ABC123" },
    });
    const data = getLoggedData(consoleLogSpy);
    expect((data.user as Record<string, unknown>).name).toBe("John");
    expect((data.user as Record<string, unknown>).phone).toBe("[REDACTED]");
    expect((data.payment as Record<string, unknown>).amount).toBe(100);
    expect((data.payment as Record<string, unknown>).mpesa_code).toBe("[REDACTED]");
  });

  it("does not recurse into arrays", () => {
    logInfo("test.event", {
      items: [{ phone: "0712345678" }, { token: "abc" }],
    });
    const data = getLoggedData(consoleLogSpy);
    const items = data.items as Array<Record<string, unknown>>;
    expect(items[0]?.phone).toBe("0712345678");
    expect(items[1]?.token).toBe("abc");
  });

  it("handles null and undefined values", () => {
    logInfo("test.event", { phone: null, token: undefined, normal: "ok" });
    const data = getLoggedData(consoleLogSpy);
    expect(data.phone).toBe("[REDACTED]");
    expect(data.token).toBe("[REDACTED]");
    expect(data.normal).toBe("ok");
  });
});

describe("logger level routing", () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;
  let consoleWarnSpy: ReturnType<typeof vi.spyOn>;
  let consoleLogSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    consoleWarnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    consoleLogSpy = vi.spyOn(console, "log").mockImplementation(() => undefined);
    vi.clearAllMocks();
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    consoleWarnSpy.mockRestore();
    consoleLogSpy.mockRestore();
  });

  it("error level uses console.error and Sentry.captureException", () => {
    log({ event: "test.error", level: "error", data: { msg: "fail" } });
    expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
    expect(Sentry.captureException).toHaveBeenCalledTimes(1);
  });

  it("warning level uses console.warn and Sentry.captureMessage", () => {
    log({ event: "test.warning", level: "warning", data: { msg: "warn" } });
    expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
    expect(Sentry.captureMessage).toHaveBeenCalledTimes(1);
  });

  it("info level uses console.log only", () => {
    log({ event: "test.info", level: "info" });
    expect(consoleLogSpy).toHaveBeenCalledTimes(1);
    expect(Sentry.captureException).not.toHaveBeenCalled();
    expect(Sentry.captureMessage).not.toHaveBeenCalled();
  });

  it("debug level uses console.log only", () => {
    log({ event: "test.debug", level: "debug" });
    expect(consoleLogSpy).toHaveBeenCalledTimes(1);
    expect(Sentry.captureException).not.toHaveBeenCalled();
    expect(Sentry.captureMessage).not.toHaveBeenCalled();
  });
});

describe("logger helper functions", () => {
  let consoleLogSpy: ReturnType<typeof vi.spyOn>;
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;
  let consoleWarnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleLogSpy = vi.spyOn(console, "log").mockImplementation(() => undefined);
    consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    consoleWarnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.clearAllMocks();
  });

  afterEach(() => {
    consoleLogSpy.mockRestore();
    consoleErrorSpy.mockRestore();
    consoleWarnSpy.mockRestore();
  });

  it("logError calls log with error level", () => {
    logError("test.error", { key: "value" });
    expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
  });

  it("logWarning calls log with warning level", () => {
    logWarning("test.warning", { key: "value" });
    expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
  });

  it("logInfo calls log with info level", () => {
    logInfo("test.info", { key: "value" });
    expect(consoleLogSpy).toHaveBeenCalledTimes(1);
  });

  it("logDebug calls log with debug level", () => {
    logDebug("test.debug", { key: "value" });
    expect(consoleLogSpy).toHaveBeenCalledTimes(1);
  });

  it("accepts optional correlationId", () => {
    logInfo("test.event", { key: "value" }, "corr-123");
    const firstCall = consoleLogSpy.mock.calls[0];
    expect(firstCall).toBeDefined();
    const parsed = JSON.parse(firstCall![0] as string);
    expect(parsed.correlationId).toBe("corr-123");
  });
});

describe("logger output format", () => {
  let consoleLogSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleLogSpy = vi.spyOn(console, "log").mockImplementation(() => undefined);
  });

  afterEach(() => {
    consoleLogSpy.mockRestore();
  });

  it("outputs JSON with event, level, timestamp, correlationId, data", () => {
    log({
      event: "test.event",
      level: "info",
      data: { message: "value" },
      correlationId: "corr-123",
    });

    const firstCall = consoleLogSpy.mock.calls[0];
    expect(firstCall).toBeDefined();
    const parsed = JSON.parse(firstCall![0] as string);
    expect(parsed.event).toBe("test.event");
    expect(parsed.level).toBe("info");
    expect(parsed.timestamp).toBeDefined();
    expect(parsed.correlationId).toBe("corr-123");
    expect(parsed.data).toEqual({ message: "value" });
  });

  it("auto-generates timestamp if not provided", () => {
    log({ event: "test.event", level: "info" });
    const firstCall = consoleLogSpy.mock.calls[0];
    expect(firstCall).toBeDefined();
    const parsed = JSON.parse(firstCall![0] as string);
    expect(parsed.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
  });
});