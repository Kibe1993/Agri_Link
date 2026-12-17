import { type NextRequest, NextResponse } from "next/server";
import { getEnv } from "@/lib/env";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { logInfo } from "@/lib/logger";

export async function POST(request: NextRequest): Promise<NextResponse> {
  const authHeader = request.headers.get("authorization");
  const env = getEnv();
  if (authHeader !== `Bearer ${env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = await getSupabaseServiceRole();
    const { data, error } = await supabase.rpc("cleanup_expired_pending_media_uploads");
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    logInfo("media.cleanup.completed", { deleted_count: data });
    return NextResponse.json({ deleted: data }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Cleanup failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}