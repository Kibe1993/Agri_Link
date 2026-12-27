import { type NextRequest, NextResponse } from "next/server";
import { getRecommendations, RecommendationError } from "@/services/recommendation.service";
import { recommendationParamsSchema } from "@/schemas/recommendation.schema";
import { getSession } from "@/services/auth.service";
import { success, failure } from "@/lib/errors";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const params: Record<string, string | string[]> = {};

  for (const [key, value] of url.searchParams.entries()) {
    if (key === "excludeListingIds") {
      params[key] = value.split(",");
    } else {
      params[key] = value;
    }
  }

  const parsed = recommendationParamsSchema.safeParse(params);
  if (!parsed.success) {
    return NextResponse.json(
      failure("validation.failed", "Invalid recommendation parameters"),
      { status: 422 },
    );
  }

  const session = await getSession();

  // Recommendations require authentication — the RPC upserts into the
  // recommendation table keyed by buyer_profile_id, and anonymous callers
  // could abuse the heavy recommend_listings RPC.
  if (!session?.profile) {
    return NextResponse.json(
      failure("auth.unauthorized", "Authentication required for recommendations"),
      { status: 401 },
    );
  }

  const buyerProfileId = session.profile.id;

  try {
    const result = await getRecommendations({
      ...parsed.data,
      buyerProfileId,
    });
    return NextResponse.json(success(result), { status: 200 });
  } catch (err) {
    if (err instanceof RecommendationError) {
      return NextResponse.json(
        failure("recommendation.failed", "Recommendation service unavailable"),
        { status: 500 },
      );
    }
    return NextResponse.json(
      failure("internal.error", "Failed to get recommendations"),
      { status: 500 },
    );
  }
}