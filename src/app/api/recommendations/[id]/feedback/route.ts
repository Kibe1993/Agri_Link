import { type NextRequest, NextResponse } from "next/server";
import { dismissRecommendation } from "@/services/recommendation.service";
import { recommendationFeedbackSchema } from "@/schemas/recommendation.schema";
import { getSession } from "@/services/auth.service";
import { success, failure } from "@/lib/errors";
import { logError } from "@/lib/logger";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: listingId } = await params;

  const session = await getSession();
  if (!session?.profile?.id) {
    return NextResponse.json(failure("auth.unauthorized", "Authentication required"), { status: 401 });
  }

  const body = await request.json();
  const parsed = recommendationFeedbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(failure("validation.failed", "Invalid feedback input"), { status: 422 });
  }

  try {
    await dismissRecommendation({
      buyerProfileId: session.profile.id,
      listingId,
      feedbackType: parsed.data.feedbackType,
    });
    return NextResponse.json(success({ dismissed: true }), { status: 200 });
  } catch (err) {
    logError("recommendation.feedback_failed", { error: err instanceof Error ? err.message : "unknown" });
    return NextResponse.json(failure("internal.error", "Failed to record feedback"), { status: 500 });
  }
}