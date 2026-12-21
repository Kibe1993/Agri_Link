import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { getReplies, createComment } from "@/services/comment.service";
import { createCommentSchema, commentPaginationSchema } from "@/schemas/comment.schema";
import { z } from "zod";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { NotFoundError } from "@/types/auth.types";
import type { OfferingTargetRef } from "@/types/interaction.types";
import { TARGET_CATEGORY_MAP } from "@/types/interaction.types";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ commentId: string }> },
) {
  const { commentId } = await params;
  const url = new URL(request.url);
  const pagination = commentPaginationSchema.safeParse({
    page: url.searchParams.get("page") ?? 1,
    pageSize: url.searchParams.get("pageSize") ?? 20,
  });
  if (!pagination.success) return NextResponse.json({ error: "Invalid pagination" }, { status: 422 });

  const session = await getSession();

  try {
    const result = await getReplies(commentId, pagination.data.page, pagination.data.pageSize, session);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed";
    const status = error instanceof Error && "statusCode" in error ? (error as { statusCode: number }).statusCode : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ commentId: string }> },
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!session.profile) return NextResponse.json({ error: "Profile required" }, { status: 400 });

  const rateLimited = await enforceRateLimit(request, RATE_LIMIT_CONFIGS.COMMENT_CREATE.endpoint, RATE_LIMIT_CONFIGS.COMMENT_CREATE.config);
  if (rateLimited) return rateLimited;

  const { commentId } = await params;

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const parsed = z.object({ body: z.string().trim().min(1).max(5000) }).safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Validation failed", details: parsed.error.issues }, { status: 422 });

  try {
    const supabase = await getSupabaseServiceRole();
    const { data: parent } = await supabase
      .from("listing_comment")
      .select("target_category, listing_id, service_offering_id, institutional_offering_id")
      .eq("id", commentId)
      .maybeSingle();

    if (!parent) throw new NotFoundError("Parent comment not found");

    const ref: OfferingTargetRef = parent.target_category === "listing"
      ? { category: "listings", offeringId: parent.listing_id! }
      : parent.target_category === "service_offering"
        ? { category: "services", offeringId: parent.service_offering_id! }
        : { category: "institutions", offeringId: parent.institutional_offering_id! };

    const comment = await createComment(session, ref, parsed.data.body, commentId);
    return NextResponse.json(comment, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed";
    const status = error instanceof Error && "statusCode" in error ? (error as { statusCode: number }).statusCode : 500;
    return NextResponse.json({ error: message }, { status });
  }
}