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
    const nowIso = new Date().toISOString();

    const { data: expiredSubscriptions, error } = await supabase
      .from("subscription")
      .select("id, profile_id, organisation_id, package")
      .eq("status", "active")
      .lt("expires_at", nowIso);

    if (error) {
      logError("cron.expire_subscriptions.query_failed", { error: error.message });
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const results: Array<{ subscriptionId: string; expired: boolean }> = [];

    if (expiredSubscriptions) {
      for (const subscription of expiredSubscriptions as Array<{ id: string; profile_id: string | null; organisation_id: string | null; package: string }>) {
        const { error: updateError } = await supabase
          .from("subscription")
          .update({ status: "expired" })
          .eq("id", subscription.id);

        if (updateError) {
          logError("cron.expire_subscriptions.update_failed", {
            subscription_id: subscription.id,
            error: updateError.message,
          });
          results.push({ subscriptionId: subscription.id, expired: false });
        } else {
          results.push({ subscriptionId: subscription.id, expired: true });
        }
      }
    }

    logInfo("cron.expire_subscriptions.completed", {
      subscriptions_expired: results.filter((r) => r.expired).length,
    });

    return NextResponse.json(
      { subscriptionsExpired: results.filter((r) => r.expired).length, results },
      { status: 200 },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Expire subscriptions cron failed";
    logError("cron.expire_subscriptions.fatal", { error: message });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}