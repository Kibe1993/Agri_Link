import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { removeFavorite } from "@/services/favorite.service";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ listingId: string }> },
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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