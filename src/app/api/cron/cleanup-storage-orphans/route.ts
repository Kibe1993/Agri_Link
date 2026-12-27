import { type NextRequest, NextResponse } from "next/server";
import { getEnv } from "@/lib/env";
import { processStorageOrphanQueue } from "@/services/storage-orphan.service";
import { logInfo, logError } from "@/lib/logger";
import { verifyCronAuth } from "@/lib/cron-auth";

export async function POST(request: NextRequest): Promise<NextResponse> {
  const authHeader = request.headers.get("authorization");
  const env = getEnv();
  if (!verifyCronAuth(authHeader, env.CRON_SECRET)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await processStorageOrphanQueue(50);
    logInfo("storage.orphan.cron_completed", result);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Orphan cleanup failed";
    logError("storage.orphan.cron_failed", { error: message });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}