import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { editComment, deleteComment } from "@/services/comment.service";
import { editCommentSchema } from "@/schemas/comment.schema";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ commentId: string }> },
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!session.profile) return NextResponse.json({ error: "Profile required" }, { status: 400 });

  const rateLimited = await enforceRateLimit(request, RATE_LIMIT_CONFIGS.COMMENT_EDIT.endpoint, RATE_LIMIT_CONFIGS.COMMENT_EDIT.config);
  if (rateLimited) return rateLimited;

  const { commentId } = await params;

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const parsed = editCommentSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Validation failed", details: parsed.error.issues }, { status: 422 });

  try {
    const comment = await editComment(session, commentId, parsed.data.body);
    return NextResponse.json(comment);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed";
    const status = error instanceof Error && "statusCode" in error ? (error as { statusCode: number }).statusCode : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ commentId: string }> },
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!session.profile) return NextResponse.json({ error: "Profile required" }, { status: 400 });

  const rateLimited = await enforceRateLimit(request, RATE_LIMIT_CONFIGS.COMMENT_EDIT.endpoint, RATE_LIMIT_CONFIGS.COMMENT_EDIT.config);
  if (rateLimited) return rateLimited;

  const { commentId } = await params;

  try {
    await deleteComment(session, commentId);
    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed";
    const status = error instanceof Error && "statusCode" in error ? (error as { statusCode: number }).statusCode : 500;
    return NextResponse.json({ error: message }, { status });
  }
}