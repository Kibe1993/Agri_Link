import { type NextRequest, NextResponse } from "next/server";
import { sendSavedSearchDigest } from "@/services/saved-search.service";
import { logInfo, logError } from "@/lib/logger";
import { verifyCronAuth } from "@/lib/cron-auth";

/**
 * GET /api/cron/saved-search-digest?frequency=daily|weekly
 *
 * Sends digest notifications for saved search matches that were not
 * sent as instant notifications. Called by Vercel cron:
 * - daily: every day at 8 AM EAT (5 AM UTC)
 * - weekly: every Monday at 8 AM EAT (5 AM UTC)
 */
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!verifyCronAuth(authHeader, cronSecret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const frequency = request.nextUrl.searchParams.get("frequency");
  if (frequency !== "daily" && frequency !== "weekly") {
    return NextResponse.json(
      { error: "Invalid frequency. Must be 'daily' or 'weekly'." },
      { status: 400 },
    );
  }

  try {
    logInfo("saved_search.digest.cron.started", { frequency });
    const digestsSent = await sendSavedSearchDigest(frequency);
    logInfo("saved_search.digest.cron.completed", { frequency, digestsSent });
    return NextResponse.json({ frequency, digestsSent }, { status: 200 });
  } catch (err) {
    logError("saved_search.digest.cron.failed", {
      frequency,
      error: err instanceof Error ? err.message : "unknown",
    });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Digest cron failed" },
      { status: 500 },
    );
  }
}

export const dynamic = "force-dynamic";