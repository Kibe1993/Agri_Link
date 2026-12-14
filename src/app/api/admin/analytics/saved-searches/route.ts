import { NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { requirePermission } from "@/lib/permissions";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { success, failure } from "@/lib/errors";
import { logError } from "@/lib/logger";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      failure("auth.unauthorized", "Authentication required"),
      { status: 401 },
    );
  }
  try {
    requirePermission(session, "admin:audit:trigger");
  } catch {
    return NextResponse.json(
      failure("auth.forbidden", "Admin access required"),
      { status: 403 },
    );
  }

  try {
    const supabase = await getSupabaseServiceRole();

    const { count: totalSavedSearches } = await supabase
      .from("saved_search")
      .select("id", { count: "exact", head: true });

    const { count: activeSavedSearches } = await supabase
      .from("saved_search")
      .select("id", { count: "exact", head: true })
      .eq("is_paused", false);

    const { data: matchData } = await supabase
      .from("saved_search_match")
      .select("saved_search_id, notification_sent");

    const matches = matchData ?? [];
    const totalMatches = matches.length;
    const notifiedMatches = matches.filter((m) => m.notification_sent).length;

    const matchCountBySearch = new Map<string, number>();
    for (const m of matches as Array<{ saved_search_id: string }>) {
      matchCountBySearch.set(
        m.saved_search_id,
        (matchCountBySearch.get(m.saved_search_id) ?? 0) + 1,
      );
    }

    const topSearches = Array.from(matchCountBySearch.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([savedSearchId, matchCount]) => ({ saved_search_id: savedSearchId, match_count: matchCount }));

    const avgMatchesPerSearch = totalSavedSearches && totalSavedSearches > 0
      ? totalMatches / totalSavedSearches
      : 0;

    const alertDeliveryRate = totalMatches > 0
      ? notifiedMatches / totalMatches
      : 0;

    return NextResponse.json(success({
      total_saved_searches: totalSavedSearches ?? 0,
      active_saved_searches: activeSavedSearches ?? 0,
      total_matches: totalMatches,
      average_matches_per_search: avgMatchesPerSearch,
      top_searches: topSearches,
      alert_delivery_rate: alertDeliveryRate,
    }));
  } catch (err) {
    logError("admin.analytics.saved_searches_failed", {
      error: err instanceof Error ? err.message : "unknown",
    });
    return NextResponse.json(
      failure("internal.error", "Failed to fetch saved-search analytics"),
      { status: 500 },
    );
  }
}