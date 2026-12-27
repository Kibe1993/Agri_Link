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

    const { data, error } = await supabase.rpc("get_recommendation_analytics" as never);

    if (error || !data) {
      throw new Error(
        `Recommendation analytics RPC failed: ${error?.message ?? "no data"}`,
      );
    }

    const result = data as {
      total_recommendations: number;
      dismissed_count: number;
      useful_count: number;
      not_relevant_count: number;
      average_relevance_score: number;
      top_categories: Array<{
        category_id: string;
        category_name: string;
        count: number;
      }>;
    };

    const dismissalRate = result.total_recommendations > 0
      ? result.dismissed_count / result.total_recommendations
      : 0;

    return NextResponse.json(success({
      total_recommendations: result.total_recommendations,
      dismissal_rate: dismissalRate,
      feedback_distribution: {
        useful: result.useful_count,
        not_relevant: result.not_relevant_count,
        dismissed: result.dismissed_count,
      },
      top_categories_by_volume: result.top_categories,
      average_relevance_score: result.average_relevance_score,
    }));
  } catch (err) {
    logError("admin.analytics.recommendations_failed", {
      error: err instanceof Error ? err.message : "unknown",
    });
    return NextResponse.json(
      failure("internal.error", "Failed to fetch recommendation analytics"),
      { status: 500 },
    );
  }
}