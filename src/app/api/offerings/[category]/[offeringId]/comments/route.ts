import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { offeringTargetRefSchema } from "@/schemas/offering-target.schema";
import { commentPaginationSchema as paginationSchema, createCommentSchema } from "@/schemas/comment.schema";
import { getTopLevelComments, createComment } from "@/services/comment.service";


export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ category: string; offeringId: string }> },
) {
  const { category, offeringId } = await params;
  const refParse = offeringTargetRefSchema.safeParse({ category, offeringId });
  if (!refParse.success) return NextResponse.json({ error: "Invalid offering reference" }, { status: 422 });

  const url = new URL(request.url);
  const pagination = paginationSchema.safeParse({
    page: url.searchParams.get("page") ?? 1,
    pageSize: url.searchParams.get("pageSize") ?? 20,
  });
  if (!pagination.success) return NextResponse.json({ error: "Invalid pagination" }, { status: 422 });

  const session = await getSession();

  try {
    const result = await getTopLevelComments(refParse.data, pagination.data.page, pagination.data.pageSize, session);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed";
    const status = error instanceof Error && "statusCode" in error ? (error as { statusCode: number }).statusCode : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ category: string; offeringId: string }> },
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!session.profile) return NextResponse.json({ error: "Profile required" }, { status: 400 });

  const rateLimited = await enforceRateLimit(request, RATE_LIMIT_CONFIGS.COMMENT_CREATE.endpoint, RATE_LIMIT_CONFIGS.COMMENT_CREATE.config);
  if (rateLimited) return rateLimited;

  const { category, offeringId } = await params;
  const refParse = offeringTargetRefSchema.safeParse({ category, offeringId });
  if (!refParse.success) return NextResponse.json({ error: "Invalid offering reference" }, { status: 422 });

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const parsed = createCommentSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Validation failed", details: parsed.error.issues }, { status: 422 });

  try {
    const comment = await createComment(session, refParse.data, parsed.data.body, parsed.data.parentCommentId);
    return NextResponse.json(comment, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed";
    const status = error instanceof Error && "statusCode" in error ? (error as { statusCode: number }).statusCode : 500;
    return NextResponse.json({ error: message }, { status });
  }
}