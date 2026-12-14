import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { getSavedSearchMatches } from "@/services/saved-search.service";
import { success, failure } from "@/lib/errors";
import { logError } from "@/lib/logger";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session || !session.profile) {
    return NextResponse.json(
      failure("auth.unauthorized", "Authentication required"),
      { status: 401 },
    );
  }

  const { id } = await params;

  try {
    const matches = await getSavedSearchMatches(session, id);
    return NextResponse.json(success(matches));
  } catch (err) {
    logError("saved_search.matches_failed", {
      id,
      error: err instanceof Error ? err.message : "unknown",
    });
    return NextResponse.json(
      failure("internal.error", "Failed to fetch matches"),
      { status: 500 },
    );
  }
}