import { type NextRequest, NextResponse } from "next/server";
import { searchListings, SearchError } from "@/services/search.service";
import { searchParamsSchema } from "@/schemas/search.schema";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";

export async function GET(request: NextRequest) {
  const rateLimited = await enforceRateLimit(
    request,
    RATE_LIMIT_CONFIGS.SEARCH.endpoint,
    RATE_LIMIT_CONFIGS.SEARCH.config,
  );
  if (rateLimited) return rateLimited;

  const url = new URL(request.url);
  const params: Record<string, string | string[]> = {};

  for (const [key, value] of url.searchParams.entries()) {
    params[key] = value;
  }

  const parsed = searchParamsSchema.safeParse(params);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: { code: "validation.failed", message: "Invalid search parameters", details: parsed.error.issues } },
      { status: 422 },
    );
  }

  try {
    const result = await searchListings({
      q: parsed.data.q,
      listingType: parsed.data.listingType,
      category: parsed.data.category,
      subcategory: parsed.data.subcategory,
      county: parsed.data.county,
      locality: parsed.data.locality,
      minPrice: parsed.data.minPrice,
      maxPrice: parsed.data.maxPrice,
      sellerType: parsed.data.sellerType,
      condition: parsed.data.condition,
      sort: parsed.data.sort,
      page: parsed.data.page,
      pageSize: parsed.data.pageSize,
      attributes: parsed.data.attributes,
      radiusKm: parsed.data.radius_km,
      originLat: parsed.data.lat,
      originLng: parsed.data.lng,
      preferences: parsed.data.preferences as { preferred_county?: string } | undefined,
    });
    return NextResponse.json({ ok: true, data: result }, { status: 200 });
  } catch (error) {
    if (error instanceof SearchError) {
      return NextResponse.json(
        { ok: false, error: { code: "search.failed", message: "Search is taking longer than expected." } },
        { status: 500 },
      );
    }
    return NextResponse.json(
      { ok: false, error: { code: "search.failed", message: "Search is taking longer than expected." } },
      { status: 500 },
    );
  }
}