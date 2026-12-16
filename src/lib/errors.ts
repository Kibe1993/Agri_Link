export type DomainErrorCode =
  | "listing.not_found"
  | "listing.not_visible"
  | "listing.already_exists"
  | "payment.initiation_failed"
  | "payment.verification_failed"
  | "payment.not_found"
  | "payment.already_fulfilled"
  | "search.failed"
  | "recommendation.failed"
  | "auth.unauthorized"
  | "auth.forbidden"
  | "auth.session_expired"
  | "moderation.already_decided"
  | "rls.blocked"
  | "rate_limited"
  | "validation.failed"
  | "internal.error"
  | "audit.preconditions_unmet"
  | "audit.disabled";

export type DomainError = {
  code: DomainErrorCode;
  message: string;
  details?: Record<string, unknown>;
};

export type ApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: DomainError };

export function success<T>(data: T): ApiResponse<T> {
  return { ok: true, data };
}

export function failure(
  code: DomainErrorCode,
  message: string,
  details?: Record<string, unknown>,
): ApiResponse<never> {
  return { ok: false, error: { code, message, details } };
}

export function isDomainError(value: unknown): value is DomainError {
  return (
    typeof value === "object" &&
    value !== null &&
    "code" in value &&
    "message" in value
  );
}

export class AppError extends Error {
  readonly code: DomainErrorCode;
  readonly details?: Record<string, unknown>;

  constructor(code: DomainErrorCode, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.details = details;
  }

  toDomainError(): DomainError {
    return { code: this.code, message: this.message, details: this.details };
  }
}