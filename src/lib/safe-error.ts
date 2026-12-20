import { logError } from "@/lib/logger";

const SAFE_ERROR_MESSAGES: Record<number, string> = {
  400: "Bad request. Please check your input and try again.",
  401: "You must be signed in to perform this action.",
  403: "You do not have permission to perform this action.",
  404: "The requested resource was not found.",
  409: "This action has already been completed.",
  422: "Validation failed. Please check your input.",
  429: "Too many requests. Please try again later.",
  500: "Something went wrong. Please try again later.",
  502: "The service is temporarily unavailable. Please try again later.",
  503: "The service is temporarily unavailable. Please try again later.",
};

export function safeErrorMessage(error: unknown, fallback: string = "Something went wrong"): string {
  if (error instanceof Error) {
    const msg = error.message;
    if ("statusCode" in error) {
      const statusCode = (error as { statusCode: number }).statusCode;
      if (SAFE_ERROR_MESSAGES[statusCode]) {
        return SAFE_ERROR_MESSAGES[statusCode];
      }
    }
    if (msg.includes("duplicate key") || msg.includes("23505")) {
      return "This already exists. Please check and try again.";
    }
    if (msg.includes("row-level security") || msg.includes("42501")) {
      return "You do not have permission to perform this action.";
    }
    if (msg.includes("foreign key") || msg.includes("23503")) {
      return "A referenced resource was not found.";
    }
  }
  return fallback;
}

export function getErrorStatusCode(error: unknown, fallback: number = 500): number {
  if (error instanceof Error && "statusCode" in error) {
    return (error as { statusCode: number }).statusCode;
  }
  if (error instanceof Error) {
    const msg = error.message;
    if (msg.includes("duplicate key") || msg.includes("23505")) return 409;
    if (msg.includes("row-level security") || msg.includes("42501")) return 403;
    if (msg.includes("foreign key") || msg.includes("23503")) return 400;
  }
  return fallback;
}

export function logAndSafeError(
  event: string,
  error: unknown,
  fallback: string = "Something went wrong",
): { message: string; status: number } {
  const status = getErrorStatusCode(error);
  const message = safeErrorMessage(error, fallback);
  logError(event, {
    raw_error: error instanceof Error ? error.message : String(error),
    status,
  });
  return { message, status };
}