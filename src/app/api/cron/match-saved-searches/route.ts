import { type NextRequest, NextResponse } from "next/server";
import { drainMatchQueue } from "@/services/saved-search.service";
import { logInfo, logError } from "@/lib/logger";
import { verifyCronAuth } from "@/lib/cron-auth";

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!verifyCronAuth(authHeader, cronSecret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const listingId = request.nextUrl.searchParams.get("listing_id") ?? undefined;

  try {
    logInfo("saved_search.cron.started", { listing_id: listingId });
    const processed = await drainMatchQueue(listingId);
    logInfo("saved_search.cron.completed", { processed });
    return NextResponse.json({ processed }, { status: 200 });
  } catch (err) {
    logError("saved_search.cron.failed", {
      error: err instanceof Error ? err.message : "unknown",
    });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Match cron failed" },
      { status: 500 },
    );
  }
}