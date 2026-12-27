import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { behaviouralEventSchema } from "@/schemas/behavioural.schema";
import { recordEvent } from "@/services/behavioural.service";
import { success, failure } from "@/lib/errors";
import { logError } from "@/lib/logger";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session || !session.profile) {
    return NextResponse.json(
      failure("auth.unauthorized", "Authentication required"),
      { status: 401 },
    );
  }

  const rateLimited = await enforceRateLimit(request, RATE_LIMIT_CONFIGS.BEHAVIOURAL_EVENT.endpoint, RATE_LIMIT_CONFIGS.BEHAVIOURAL_EVENT.config);
  if (rateLimited) return rateLimited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      failure("validation.failed", "Invalid JSON body"),
      { status: 422 },
    );
  }

  const parsed = behaviouralEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      failure("validation.failed", parsed.error.message),
      { status: 422 },
    );
  }

  void recordEvent({
    buyerProfileId: session.profile.id,
    eventType: parsed.data.eventType,
    eventContext: parsed.data.eventContext,
    isExplicit: parsed.data.isExplicit,
  }).catch((err) => {
    logError("behavioural.events.route_failed", {
      event_type: parsed.data.eventType,
      error: err instanceof Error ? err.message : "unknown",
    });
  });

  return NextResponse.json(success({ accepted: true }), { status: 202 });
}