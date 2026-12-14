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

    const { count: totalRecommendations } = await supabase
      .from("recommendation")
      .select("id", { count: "exact", head: true });

    const { data: feedbackData } = await supabase
      .from("recommendation_feedback")
      .select("feedback_type");

    const feedback = feedbackData ?? [];
    const usefulCount = feedback.filter((f) => (f as { feedback_type: string }).feedback_type === "useful").length;
    const notRelevantCount = feedback.filter((f) => (f as { feedback_type: string }).feedback_type === "not_relevant").length;
    const dismissedCount = feedback.filter((f) => (f as { feedback_type: string }).feedback_type === "dismissed").length;

    const totalFeedback = feedback.length;
    const dismissalRate = totalRecommendations && totalRecommendations > 0
      ? dismissedCount / totalRecommendations
      : 0;

    const { data: recData } = await supabase
      .from("recommendation")
      .select("relevance_score, listing:listing_id ( category:category_id ( id, name ) )");

    const recs = recData ?? [];
    const categoryVolume = new Map<string, { category_id: string; category_name: string; count: number }>();
    let totalRelevanceScore = 0;
    let relevanceCount = 0;

    for (const rec of recs as Array<{
      relevance_score: number | null;
      listing: { category: { id: string; name: string } | null } | null;
    }>) {
      if (rec.relevance_score !== null) {
        totalRelevanceScore += rec.relevance_score;
        relevanceCount++;
      }
      const category = rec.listing?.category;
      if (category) {
        const existing = categoryVolume.get(category.id);
        if (existing) {
          existing.count++;
        } else {
          categoryVolume.set(category.id, {
            category_id: category.id,
            category_name: category.name,
            count: 1,
          });
        }
      }
    }

    const topCategoriesByVolume = Array.from(categoryVolume.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const avgRelevanceScore = relevanceCount > 0
      ? totalRelevanceScore / relevanceCount
      : 0;

    return NextResponse.json(success({
      total_recommendations: totalRecommendations ?? 0,
      dismissal_rate: dismissalRate,
      feedback_distribution: {
        useful: usefulCount,
        not_relevant: notRelevantCount,
        dismissed: dismissedCount,
      },
      top_categories_by_volume: topCategoriesByVolume,
      average_relevance_score: avgRelevanceScore,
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