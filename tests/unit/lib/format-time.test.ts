import { describe, it, expect, vi, afterEach } from "vitest";
import { formatRelativeTime } from "@/lib/format-time";

describe("formatRelativeTime", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  function withNow(nowMs: number): void {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(nowMs));
  }

  it("returns 'just now' for 0–59 seconds", () => {
    withNow(Date.UTC(2026, 5, 30, 12, 0, 0));
    expect(formatRelativeTime("2026-06-30T12:00:00Z")).toBe("just now");
    expect(formatRelativeTime("2026-06-30T11:59:59Z")).toBe("just now");
    expect(formatRelativeTime("2026-06-30T12:00:30Z")).toBe("just now");
    expect(formatRelativeTime("2026-06-30T12:00:59Z")).toBe("just now");
  });

  it("returns minutes boundary (1m to 59m)", () => {
    withNow(Date.UTC(2026, 5, 30, 12, 0, 0));
    expect(formatRelativeTime("2026-06-30T11:59:00Z")).toBe("1m ago");
    expect(formatRelativeTime("2026-06-30T11:01:00Z")).toBe("59m ago");
  });

  it("returns hours boundary (1h to 23h)", () => {
    withNow(Date.UTC(2026, 5, 30, 12, 0, 0));
    expect(formatRelativeTime("2026-06-30T11:00:00Z")).toBe("1h ago");
    expect(formatRelativeTime("2026-06-29T13:00:00Z")).toBe("23h ago");
  });

  it("returns days boundary (1d to 6d)", () => {
    withNow(Date.UTC(2026, 5, 30, 12, 0, 0));
    expect(formatRelativeTime("2026-06-29T12:00:00Z")).toBe("1d ago");
    expect(formatRelativeTime("2026-06-24T12:00:00Z")).toBe("6d ago");
  });

  it("returns weeks boundary (1w to 3w)", () => {
    withNow(Date.UTC(2026, 5, 30, 12, 0, 0));
    expect(formatRelativeTime("2026-06-23T12:00:00Z")).toBe("1w ago");
    expect(formatRelativeTime("2026-06-09T12:00:00Z")).toBe("3w ago");
  });

  it("returns months boundary (1mo to 11mo)", () => {
    withNow(Date.UTC(2026, 5, 30, 12, 0, 0));
    // ~30 days
    expect(formatRelativeTime("2026-05-31T12:00:00Z")).toBe("1mo ago");
    // ~330 days
    expect(formatRelativeTime("2025-08-03T12:00:00Z")).toBe("11mo ago");
  });

  it("returns years for ~365 days and beyond", () => {
    withNow(Date.UTC(2026, 5, 30, 12, 0, 0));
    expect(formatRelativeTime("2025-06-30T12:00:00Z")).toBe("1y ago");
    expect(formatRelativeTime("2023-06-30T12:00:00Z")).toBe("3y ago");
  });

  it("returns 'just now' for future timestamps", () => {
    withNow(Date.UTC(2026, 5, 30, 12, 0, 0));
    expect(formatRelativeTime("2026-06-30T13:00:00Z")).toBe("just now");
  });
});