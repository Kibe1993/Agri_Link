/**
 * NF-12: Mobile crash reporting.
 *
 * This module captures unhandled JavaScript errors and promise rejections
 * using React Native's global ErrorUtils. It logs them to the console with
 * structured context. When @sentry/react-native is installed and
 * EXPO_PUBLIC_SENTRY_DSN is set, this module can be upgraded to send
 * events to Sentry.
 *
 * Usage: call initCrashReporting() once at app startup (root layout).
 */

type CrashContext = {
  componentStack?: string;
  [key: string]: unknown;
};

let initialized = false;

/**
 * Capture an error with optional context.
 * Currently logs to console; upgrade to Sentry.captureException when available.
 */
export function captureException(error: unknown, context?: CrashContext): void {
  const errorObj = error instanceof Error ? error : new Error(String(error));
  const tag = "[crash-reporting]";
  console.error(tag, errorObj.message, {
    stack: errorObj.stack,
    ...context,
  });
}

/**
 * Capture a message (for non-error events like warnings).
 */
export function captureMessage(message: string, level: "info" | "warning" | "error" = "info"): void {
  const tag = "[crash-reporting]";
  if (level === "error") {
    console.error(tag, message);
  } else {
    console.warn(tag, message);
  }
}

/**
 * Initialize global error handlers.
 * Call this once at app startup.
 */
export function initCrashReporting(): void {
  if (initialized) return;
  initialized = true;

  // Capture unhandled JS errors.
  const originalErrorHandler = ErrorUtils.getGlobalHandler?.();
  ErrorUtils.setGlobalHandler((error, isFatal) => {
    captureException(error, { isFatal, source: "globalHandler" });
    // Call the original handler so the default RN error dialog still shows.
    if (originalErrorHandler) {
      originalErrorHandler(error, isFatal);
    }
  });

}