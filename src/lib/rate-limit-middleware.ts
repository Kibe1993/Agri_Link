import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { checkRateLimit, RATE_LIMITS } from "@/lib/rate-limit";

type RateLimitConfig = {
  max: number;
  windowMinutes: number;
};

function getIdentifier(request: NextRequest, clerkUserId: string | null): string {
  if (clerkUserId) return `user:${clerkUserId}`;
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded ? forwarded.split(",")[0]?.trim() : null;
  const ua = request.headers.get("user-agent") ?? "";
  return `anon:${ip ?? "unknown"}:${ua.slice(0, 50)}`;
}

export async function enforceRateLimit(
  request: NextRequest,
  endpoint: string,
  config: RateLimitConfig,
): Promise<NextResponse | null> {
  const session = await getSession();
  const identifier = getIdentifier(request, session?.clerkUserId ?? null);

  const result = await checkRateLimit(identifier, endpoint, config.max, config.windowMinutes);
  if (!result.allowed) {
    const retryAfter = result.retryAfter ?? config.windowMinutes * 60;
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(Math.ceil(retryAfter)) },
      },
    );
  }
  return null;
}

export const RATE_LIMIT_CONFIGS = {
  PAYMENT_INITIATION: { endpoint: "payment:initiate", config: RATE_LIMITS.PAYMENT_INITIATION },
  SEARCH: { endpoint: "search", config: RATE_LIMITS.SEARCH },
  LISTING_CREATE: { endpoint: "listing:create", config: { max: 20, windowMinutes: 60 } },
  LISTING_PUBLISH: { endpoint: "listing:publish", config: { max: 10, windowMinutes: 60 } },
  IMAGE_UPLOAD: { endpoint: "image:upload", config: RATE_LIMITS.IMAGE_UPLOAD },
  CONTACT: { endpoint: "contact", config: RATE_LIMITS.CONTACT_EVENT },
  SAVED_SEARCH: { endpoint: "saved-search", config: { max: 20, windowMinutes: 60 } },
  OFFERING_CREATE: { endpoint: "offering:create", config: { max: 20, windowMinutes: 60 } },
  ADMIN_MUTATION: { endpoint: "admin:mutation", config: { max: 50, windowMinutes: 5 } },
  DISCOVERY: { endpoint: "discovery", config: { max: 30, windowMinutes: 5 } },
  MEDIA_UPLOAD: { endpoint: "media:upload", config: { max: 30, windowMinutes: 1 } },
  CREDIT_PURCHASE: { endpoint: "credit:purchase", config: { max: 10, windowMinutes: 60 } },
  REPORT_SUBMIT: { endpoint: "report:submit", config: { max: 10, windowMinutes: 60 } },
  FAVORITE_TOGGLE: { endpoint: "favorite:toggle", config: { max: 60, windowMinutes: 5 } },
  NOTIFICATION_READ: { endpoint: "notification:read", config: { max: 60, windowMinutes: 5 } },
  ONBOARDING_SUBMIT: { endpoint: "onboarding:submit", config: { max: 5, windowMinutes: 60 } },
  PROFILE_SETTINGS_UPDATE: { endpoint: "profile:settings", config: { max: 20, windowMinutes: 60 } },
  ACCOUNT_DELETE: { endpoint: "account:delete", config: { max: 3, windowMinutes: 60 } },
  COMMENT_CREATE: { endpoint: "comment:create", config: { max: 30, windowMinutes: 60 } },
  COMMENT_EDIT: { endpoint: "comment:edit", config: { max: 60, windowMinutes: 60 } },
  REACTION_TOGGLE: { endpoint: "reaction:toggle", config: { max: 120, windowMinutes: 5 } },
  SHARE_EVENT: { endpoint: "share:event", config: { max: 60, windowMinutes: 5 } },
  COMMENT_REPORT: { endpoint: "comment:report", config: { max: 10, windowMinutes: 60 } },
  COMMENT_MODERATION: { endpoint: "comment:moderation", config: { max: 100, windowMinutes: 5 } },
  BEHAVIOURAL_EVENT: { endpoint: "behavioural:event", config: { max: 200, windowMinutes: 5 } },
} as const;