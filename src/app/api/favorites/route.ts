import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { addFavorite, getFavorites, isFavorited, removeFavorite } from "@/services/favorite.service";
import { z } from "zod";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";

const addFavoriteSchema = z.object({
  listing_id: z.string().uuid("Valid listing ID is required"),
});

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const favorites = await getFavorites(session);
    return NextResponse.json({ favorites }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch favorites";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rateLimited = await enforceRateLimit(request, RATE_LIMIT_CONFIGS.FAVORITE_TOGGLE.endpoint, RATE_LIMIT_CONFIGS.FAVORITE_TOGGLE.config);
  if (rateLimited) return rateLimited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = addFavoriteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    // L-01 fix: POST /favorites is a toggle — if already favorited, remove it.
    const alreadyFavorited = await isFavorited(session, parsed.data.listing_id);
    if (alreadyFavorited) {
      await removeFavorite(session, parsed.data.listing_id);
      return NextResponse.json({ favorited: false }, { status: 200 });
    }
    const favorite = await addFavorite(session, parsed.data.listing_id);
    return NextResponse.json({ favorited: true, favorite }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to add favorite";
    const status = error instanceof Error && "statusCode" in error
      ? (error as { statusCode: number }).statusCode
      : 500;
    return NextResponse.json({ error: message }, { status });
  }
}