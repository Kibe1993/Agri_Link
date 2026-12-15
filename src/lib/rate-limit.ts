import { getSupabaseServiceRole } from "@/lib/supabase/service-role";

type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfter?: number;
};

export async function checkRateLimit(
  identifier: string,
  endpoint: string,
  max: number,
  windowMinutes: number,
): Promise<RateLimitResult> {
  const supabase = await getSupabaseServiceRole();
  const { data, error } = await supabase.rpc("check_rate_limit", {
    p_identifier: identifier,
    p_endpoint: endpoint,
    p_max: max,
    p_window_minutes: windowMinutes,
  });

  if (error || !data) {
    console.error("rate_limit.check_failed", {
      identifier,
      endpoint,
      error: error?.message ?? "no data returned",
    });
    return { allowed: true, remaining: max };
  }

  const result = data as {
    allowed: boolean;
    remaining: number;
    retry_after: number | null;
  };
  return {
    allowed: result.allowed,
    remaining: result.remaining,
    retryAfter: result.retry_after ?? undefined,
  };
}

export const RATE_LIMITS = {
  PAYMENT_INITIATION: { max: 10, windowMinutes: 60 },
  CONTACT_EVENT: { max: 10, windowMinutes: 60 },
  LISTING_VIEW: { max: 60, windowMinutes: 60 },
  SEARCH: { max: 30, windowMinutes: 1 },
  IMAGE_UPLOAD: { max: 20, windowMinutes: 60 },
  LOGIN_ADJACENT: { max: 10, windowMinutes: 10 },
} as const;