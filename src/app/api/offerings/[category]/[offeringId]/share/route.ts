import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { offeringTargetRefSchema } from "@/schemas/offering-target.schema";
import { shareSchema } from "@/schemas/share.schema";
import { recordShareEvent } from "@/services/share.service";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ category: string; offeringId: string }> },
) {
  const session = await getSession();

  const rateLimited = await enforceRateLimit(request, RATE_LIMIT_CONFIGS.SHARE_EVENT.endpoint, RATE_LIMIT_CONFIGS.SHARE_EVENT.config);
  if (rateLimited) return rateLimited;

  const { category, offeringId } = await params;
  const refParse = offeringTargetRefSchema.safeParse({ category, offeringId });
  if (!refParse.success) return NextResponse.json({ error: "Invalid offering reference" }, { status: 422 });

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const parsed = shareSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Validation failed", details: parsed.error.issues }, { status: 422 });

  try {
    const forwarded = request.headers.get("x-forwarded-for");
    const ip = forwarded ? forwarded.split(",")[0]?.trim() : null;
    const ua = request.headers.get("user-agent") ?? "";
    const visitorIdentifier = session?.profile?.id ? null : `anon:${ip ?? "unknown"}:${ua.slice(0, 50)}`;

    await recordShareEvent(
      refParse.data,
      parsed.data.method,
      parsed.data.status ?? "initiated",
      session,
      visitorIdentifier,
    );
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}