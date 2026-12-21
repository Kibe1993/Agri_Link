import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { requirePermission } from "@/lib/permissions";
import { moderationDecisionSchema } from "@/schemas/comment-moderation.schema";
import { applyModerationDecision } from "@/services/comment-moderation.service";
import { AuthorizationError } from "@/types/auth.types";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ commentId: string }> },
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rateLimited = await enforceRateLimit(
    request,
    RATE_LIMIT_CONFIGS.COMMENT_MODERATION.endpoint,
    RATE_LIMIT_CONFIGS.COMMENT_MODERATION.config,
  );
  if (rateLimited) return rateLimited;

  try {
    requirePermission(session, "moderation:comment:decide");
  } catch (error) {
    if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: 403 });
    throw error;
  }

  const { commentId } = await params;

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const parsed = moderationDecisionSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Validation failed", details: parsed.error.issues }, { status: 422 });

  try {
    const result = await applyModerationDecision(session, commentId, parsed.data.action, parsed.data.reason);
    return NextResponse.json({ success: true, comment: result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed";
    const status = error instanceof Error && "statusCode" in error ? (error as { statusCode: number }).statusCode : 500;
    return NextResponse.json({ error: message }, { status });
  }
}