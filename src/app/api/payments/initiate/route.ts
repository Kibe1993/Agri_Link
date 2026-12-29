import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { initiatePayment } from "@/services/payment.service";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";
import { z } from "zod";

const initiatePaymentSchema = z.object({
  listing_id: z.string().uuid().optional(),
  credit_bundle_id: z.string().uuid().optional(),
  credit_package_id: z.string().uuid().optional(),
  featured_listing_id: z.string().uuid().optional(),
  business_package: z.enum(["starter", "growth", "premium"]).optional(),
  renewal_listing_id: z.string().uuid().optional(),
  buyer_request_id: z.string().uuid().optional(),
  publish_listing_id: z.string().uuid().optional(),
  /** Override phone number for M-Pesa STK push. */
  phone_number: z.string().min(10).max(20).optional(),
  /** Client-generated idempotency key (optional, server generates if absent). */
  idempotencyKey: z.string().optional(),
  /** Client-side fee hint (optional, server resolves authoritative price). */
  feeAmount: z.number().positive().optional(),
});

export async function POST(request: NextRequest) {
  const rateLimited = await enforceRateLimit(
    request,
    RATE_LIMIT_CONFIGS.PAYMENT_INITIATION.endpoint,
    RATE_LIMIT_CONFIGS.PAYMENT_INITIATION.config,
  );
  if (rateLimited) return rateLimited;

  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = initiatePaymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    const result = await initiatePayment(session, parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const message = safeErrorMessage(error, "Payment initiation failed");
    const status = getErrorStatusCode(error, 502);
    return NextResponse.json({ error: message }, { status });
  }
}