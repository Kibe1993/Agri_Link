import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { initiateBuyerRequestRenewal } from "@/services/buyer-request-renewal.service";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const { id } = await params;
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rateLimited = await enforceRateLimit(
    request,
    RATE_LIMIT_CONFIGS.PAYMENT_INITIATION.endpoint,
    RATE_LIMIT_CONFIGS.PAYMENT_INITIATION.config,
  );
  if (rateLimited) return rateLimited;

  try {
    const result = await initiateBuyerRequestRenewal(session, id);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const status = getErrorStatusCode(error);
    const message = safeErrorMessage(error, "Failed to initiate buyer request renewal");
    return NextResponse.json({ error: message }, { status });
  }
}