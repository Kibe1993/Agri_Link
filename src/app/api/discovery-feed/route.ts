import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { getDiscoveryFeed } from "@/services/discovery-feed.service";
import { feedQuerySchema } from "@/schemas/discovery-feed.schema";
import { success, failure } from "@/lib/errors";
import { logError } from "@/lib/logger";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session || !session.profile) {
    return NextResponse.json(
      failure("auth.unauthorized", "Authentication required"),
      { status: 401 },
    );
  }

  const rateLimited = await enforceRateLimit(request, RATE_LIMIT_CONFIGS.DISCOVERY.endpoint, RATE_LIMIT_CONFIGS.DISCOVERY.config);
  if (rateLimited) return rateLimited;

  const params = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = feedQuerySchema.safeParse(params);
  if (!parsed.success) {
    return NextResponse.json(
      failure("validation.failed", parsed.error.message),
      { status: 422 },
    );
  }

  try {
    const feed = await getDiscoveryFeed(
      session.profile.id,
      parsed.data.page,
      parsed.data.page_size,
    );
    return NextResponse.json(success(feed));
  } catch (err) {
    logError("discovery_feed.fetch_failed", {
      error: err instanceof Error ? err.message : "unknown",
    });
    return NextResponse.json(
      failure("internal.error", "Failed to fetch discovery feed"),
      { status: 500 },
    );
  }
}