import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { removeFavorite } from "@/services/favorite.service";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ listingId: string }> },
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rateLimited = await enforceRateLimit(request, RATE_LIMIT_CONFIGS.FAVORITE_TOGGLE.endpoint, RATE_LIMIT_CONFIGS.FAVORITE_TOGGLE.config);
  if (rateLimited) return rateLimited;

  const { listingId } = await params;
  try {
    await removeFavorite(session, listingId);
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to remove favorite";
    const status = error instanceof Error && "statusCode" in error
      ? (error as { statusCode: number }).statusCode
      : 500;
    return NextResponse.json({ error: message }, { status });
  }
}