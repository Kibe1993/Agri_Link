import { type NextRequest, NextResponse } from "next/server";
import { applyBehaviouralDecay } from "@/services/behavioural.service";
import { logInfo, logError } from "@/lib/logger";
import { timingSafeEqual } from "crypto";

/** SE-2: constant-time comparison for cron secret */
function isCronAuthorized(authHeader: string | null, cronSecret: string | undefined): boolean {
  if (!cronSecret || !authHeader) return false;
  const expected = `Bearer ${cronSecret}`;
  const a = Buffer.from(authHeader);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!isCronAuthorized(authHeader, cronSecret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    logInfo("cron.behavioural_decay.started", {});
    const decayedEvents = await applyBehaviouralDecay();
    logInfo("cron.behavioural_decay.completed", { decayed_events: decayedEvents });

    return NextResponse.json(
      { behaviouralDecayedEvents: decayedEvents },
      { status: 200 },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Behavioural decay cron failed";
    logError("cron.behavioural_decay.fatal", { error: message });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}