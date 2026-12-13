import { logError, logWarning, logInfo } from "@/lib/logger";

type ErrorContext = Record<string, string | number | boolean | null | undefined>;

export function captureError(
  message: string,
  context?: ErrorContext,
  tags?: string[],
): void {
  const event = tags?.includes("payment")
    ? "payment.error"
    : tags?.includes("moderation")
      ? "moderation.error"
      : "application.error";
  logError(event, { message, ...context });
}

export function captureWarning(message: string, context?: ErrorContext): void {
  logWarning("application.warning", { message, ...context });
}

export function captureInfo(message: string, context?: ErrorContext): void {
  logInfo("application.info", { message, ...context });
}

export function capturePaymentFailure(
  paymentId: string,
  reason: string,
  context?: ErrorContext,
): void {
  logError("payment.failure", { payment_id: paymentId, reason, ...context });
}

export function captureRouteLatency(
  route: string,
  durationMs: number,
  thresholdMs = 2000,
): void {
  if (durationMs > thresholdMs) {
    logWarning("route.slow", {
      route,
      duration_ms: durationMs,
      threshold_ms: thresholdMs,
    });
  }
}