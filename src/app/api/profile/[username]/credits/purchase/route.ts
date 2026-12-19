import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/services/auth.service";
import { initiatePayment } from "@/services/payment.service";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";

const purchaseSchema = z.object({
  credit_package_id: z.string().uuid(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> },
) {
  const { username } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.profile?.username !== username) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const rateLimited = await enforceRateLimit(request, RATE_LIMIT_CONFIGS.CREDIT_PURCHASE.endpoint, RATE_LIMIT_CONFIGS.CREDIT_PURCHASE.config);
  if (rateLimited) return rateLimited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = purchaseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.issues }, { status: 422 });
  }

  try {
    const result = await initiatePayment(session, { credit_package_id: parsed.data.credit_package_id });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to initiate credit purchase");
    return NextResponse.json({ error: message }, { status });
  }
}