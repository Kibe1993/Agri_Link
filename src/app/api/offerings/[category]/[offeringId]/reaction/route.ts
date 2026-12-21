import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { offeringTargetRefSchema } from "@/schemas/offering-target.schema";
import { reactionSchema } from "@/schemas/reaction.schema";
import { setListingReaction, getListingReactionSummary } from "@/services/reaction.service";
import { AuthorizationError } from "@/types/auth.types";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ category: string; offeringId: string }> },
) {
  const { category, offeringId } = await params;
  const refParse = offeringTargetRefSchema.safeParse({ category, offeringId });
  if (!refParse.success) return NextResponse.json({ error: "Invalid offering reference" }, { status: 422 });

  const session = await getSession();

  try {
    const result = await getListingReactionSummary(refParse.data, session);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed";
    const status = error instanceof Error && "statusCode" in error ? (error as { statusCode: number }).statusCode : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ category: string; offeringId: string }> },
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!session.profile) return NextResponse.json({ error: "Profile required" }, { status: 400 });

  const rateLimited = await enforceRateLimit(request, RATE_LIMIT_CONFIGS.REACTION_TOGGLE.endpoint, RATE_LIMIT_CONFIGS.REACTION_TOGGLE.config);
  if (rateLimited) return rateLimited;

  const { category, offeringId } = await params;
  const refParse = offeringTargetRefSchema.safeParse({ category, offeringId });
  if (!refParse.success) return NextResponse.json({ error: "Invalid offering reference" }, { status: 422 });

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const parsed = reactionSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Validation failed", details: parsed.error.issues }, { status: 422 });

  try {
    const result = await setListingReaction(session, refParse.data, parsed.data.reaction);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed";
    const status = error instanceof Error && "statusCode" in error ? (error as { statusCode: number }).statusCode : 500;
    return NextResponse.json({ error: message }, { status });
  }
}