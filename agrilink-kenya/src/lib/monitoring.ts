const isProduction = process.env.NODE_ENV === "production";

type ErrorContext = Record<string, string | number | boolean | null | undefined>;

interface MonitoringEvent {
  message: string;
  level: "error" | "warning" | "info";
  context?: ErrorContext;
  tags?: string[];
  timestamp: string;
}

const PII_SCRUB_KEYS = [
  "password",
  "token",
  "secret",
  "api_key",
  "apikey",
  "authorization",
  "phone",
  "email",
  "mpesa_code",
  "checkout_request_id",
  "account_reference",
];

function scrubContext(context: ErrorContext): ErrorContext {
  const scrubbed: ErrorContext = {};
  for (const [key, value] of Object.entries(context)) {
    const lowerKey = key.toLowerCase();
    const isPii = PII_SCRUB_KEYS.some((p) => lowerKey.includes(p));
    scrubbed[key] = isPii ? "[REDACTED]" : value;
  }
  return scrubbed;
}

function emit(event: MonitoringEvent): void {
  if (!isProduction) {
    const label = event.level === "error" ? "ERROR" : event.level === "warning" ? "WARN" : "INFO";
    console.error(`[${label}] ${event.message}`, event.context ?? {});
    return;
  }
  console.error(JSON.stringify(event));
}

export function captureError(message: string, context?: ErrorContext, tags?: string[]): void {
  emit({
    message,
    level: "error",
    context: context ? scrubContext(context) : undefined,
    tags,
    timestamp: new Date().toISOString(),
  });
}

export function captureWarning(message: string, context?: ErrorContext): void {
  emit({
    message,
    level: "warning",
    context: context ? scrubContext(context) : undefined,
    timestamp: new Date().toISOString(),
  });
}

export function capturePaymentFailure(
  paymentId: string,
  reason: string,
  context?: ErrorContext
): void {
  captureError(`Payment failure: ${reason}`, { payment_id: paymentId, ...context }, ["payment"]);
}

export function captureRouteLatency(
  route: string,
  durationMs: number,
  thresholdMs = 2000
): void {
  if (durationMs > thresholdMs) {
    captureWarning(`Slow route: ${route} took ${durationMs}ms`, {
      route,
      duration_ms: durationMs,
      threshold_ms: thresholdMs,
    });
  }
}