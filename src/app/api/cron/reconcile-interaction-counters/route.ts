import { type NextRequest, NextResponse } from "next/server";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { logInfo, logError } from "@/lib/logger";
import { verifyCronAuth } from "@/lib/cron-auth";

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!verifyCronAuth(authHeader, cronSecret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = await getSupabaseServiceRole();
    const { data, error } = await supabase.rpc("reconcile_interaction_counters");

    if (error) {
      logError("interaction.reconcile_failed", { error: error.message });
      return NextResponse.json({ error: "Reconciliation failed" }, { status: 500 });
    }

    const correctedCount = (data as number | null) ?? 0;
    logInfo("interaction.reconciled", { corrected_rows: correctedCount });

    return NextResponse.json({ success: true, correctedRows: correctedCount });
  } catch (err) {
    logError("interaction.reconcile_exception", {
      error: err instanceof Error ? err.message : "unknown",
    });
    return NextResponse.json({ error: "Reconciliation failed" }, { status: 500 });
  }
}