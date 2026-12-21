import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { requirePermission } from "@/lib/permissions";
import { reportQueueQuerySchema } from "@/schemas/comment-moderation.schema";
import { getReportQueue } from "@/services/comment-moderation.service";
import { AuthorizationError } from "@/types/auth.types";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rateLimited = await enforceRateLimit(
    request,
    RATE_LIMIT_CONFIGS.COMMENT_MODERATION.endpoint,
    RATE_LIMIT_CONFIGS.COMMENT_MODERATION.config,
  );
  if (rateLimited) return rateLimited;

  try {
    requirePermission(session, "moderation:comment:read");
  } catch (error) {
    if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: 403 });
    throw error;
  }

  const url = new URL(request.url);
  const parsed = reportQueueQuerySchema.safeParse({
    status: url.searchParams.get("status") ?? undefined,
    page: url.searchParams.get("page") ?? 1,
    pageSize: url.searchParams.get("pageSize") ?? 20,
  });
  if (!parsed.success) return NextResponse.json({ error: "Invalid query", details: parsed.error.issues }, { status: 422 });

  try {
    const result = await getReportQueue(session, parsed.data);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed";
    const status = error instanceof Error && "statusCode" in error ? (error as { statusCode: number }).statusCode : 500;
    return NextResponse.json({ error: message }, { status });
  }
}