export type PublicationAuthorisationErrorCode =
  | "LISTING_NOT_FOUND"
  | "LISTING_NOT_PUBLISHABLE"
  | "NOT_OWNER"
  | "ALREADY_AUTHORISED"
  | "INSUFFICIENT_CREDITS"
  | "NO_SUBSCRIPTION_ALLOWANCE"
  | "PAYMENT_NOT_VERIFIED"
  | "NO_FREE_ENTITLEMENT"
  | "BYPASS_REASON_REQUIRED"
  | "PERMISSION_DENIED"
  | "PRICING_NOT_CONFIGURED";

const ERROR_STATUS_MAP: Record<PublicationAuthorisationErrorCode, number> = {
  LISTING_NOT_FOUND: 404,
  LISTING_NOT_PUBLISHABLE: 422,
  NOT_OWNER: 403,
  ALREADY_AUTHORISED: 409,
  INSUFFICIENT_CREDITS: 402,
  NO_SUBSCRIPTION_ALLOWANCE: 402,
  PAYMENT_NOT_VERIFIED: 402,
  NO_FREE_ENTITLEMENT: 422,
  BYPASS_REASON_REQUIRED: 422,
  PERMISSION_DENIED: 403,
  PRICING_NOT_CONFIGURED: 500,
};

export class PublicationAuthorisationError extends Error {
  readonly code: PublicationAuthorisationErrorCode;
  readonly statusCode: number;

  constructor(code: PublicationAuthorisationErrorCode, message: string) {
    super(message);
    this.name = "PublicationAuthorisationError";
    this.code = code;
    this.statusCode = ERROR_STATUS_MAP[code];
  }
}

const RPC_EXCEPTION_MAP: Array<{ pattern: RegExp; code: PublicationAuthorisationErrorCode }> = [
  { pattern: /^Listing not found/, code: "LISTING_NOT_FOUND" },
  { pattern: /^Cannot publish listing in status/, code: "LISTING_NOT_PUBLISHABLE" },
  { pattern: /^Not authorized to publish this listing/, code: "NOT_OWNER" },
  { pattern: /^Publication already satisfied/, code: "ALREADY_AUTHORISED" },
  { pattern: /^No credits available/, code: "INSUFFICIENT_CREDITS" },
  { pattern: /^Insufficient credits/, code: "INSUFFICIENT_CREDITS" },
  { pattern: /^No active subscription/, code: "NO_SUBSCRIPTION_ALLOWANCE" },
  { pattern: /^Payment not verified/, code: "PAYMENT_NOT_VERIFIED" },
  { pattern: /^No valid free entitlement/, code: "NO_FREE_ENTITLEMENT" },
  { pattern: /^Bypass reason required/, code: "BYPASS_REASON_REQUIRED" },
];

export function mapRpcExceptionToAuthorisationError(rpcMessage: string): PublicationAuthorisationError {
  for (const { pattern, code } of RPC_EXCEPTION_MAP) {
    if (pattern.test(rpcMessage)) {
      return new PublicationAuthorisationError(code, rpcMessage);
    }
  }
  return new PublicationAuthorisationError("LISTING_NOT_PUBLISHABLE", rpcMessage);
}