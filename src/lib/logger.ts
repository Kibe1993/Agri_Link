import * as Sentry from "@sentry/nextjs";

type LogLevel = "debug" | "info" | "warning" | "error";

type LogEvent = {
  event: string;
  level: LogLevel;
  data?: Record<string, unknown>;
  correlationId?: string;
  timestamp?: string;
};

const SENSITIVE_KEYS =
  /phone|secret|token|password|key|mpesa_code|checkout_request_id|account_reference|authorization/i;

function redact(data: Record<string, unknown>): Record<string, unknown> {
  const redacted: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (SENSITIVE_KEYS.test(key)) {
      redacted[key] = "[REDACTED]";
    } else if (typeof value === "object" && value !== null && !Array.isArray(value)) {
      redacted[key] = redact(value as Record<string, unknown>);
    } else {
      redacted[key] = value;
    }
  }
  return redacted;
}

export function log(event: LogEvent): void {
  const timestamp = event.timestamp ?? new Date().toISOString();
  const data = event.data ? redact(event.data) : undefined;
  const logEntry = {
    event: event.event,
    level: event.level,
    timestamp,
    correlationId: event.correlationId,
    data,
  };

  if (event.level === "error") {
    console.error(JSON.stringify(logEntry));
    const sentryError = new Error(event.event);
    sentryError.name = `LogError:${event.event}`;
    Sentry.captureException(sentryError, {
      tags: {
        event: event.event,
        correlation_id: event.correlationId,
      },
      extra: data as Record<string, unknown> | undefined,
    });
  } else if (event.level === "warning") {
    console.warn(JSON.stringify(logEntry));
    Sentry.captureMessage(event.event, {
      level: "warning",
      tags: {
        event: event.event,
        correlation_id: event.correlationId,
      },
      extra: data as Record<string, unknown> | undefined,
    });
  } else {
    console.log(JSON.stringify(logEntry));
  }
}

export function logError(
  event: string,
  data?: Record<string, unknown>,
  correlationId?: string,
): void {
  log({ event, level: "error", data, correlationId });
}

export function logWarning(
  event: string,
  data?: Record<string, unknown>,
  correlationId?: string,
): void {
  log({ event, level: "warning", data, correlationId });
}

export function logInfo(
  event: string,
  data?: Record<string, unknown>,
  correlationId?: string,
): void {
  log({ event, level: "info", data, correlationId });
}

export function logDebug(
  event: string,
  data?: Record<string, unknown>,
  correlationId?: string,
): void {
  log({ event, level: "debug", data, correlationId });
}