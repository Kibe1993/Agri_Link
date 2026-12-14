import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { initiatePayment } from "@/services/payment.service";
import { z } from "zod";

const initiatePaymentSchema = z.object({
  listing_id: z.string().uuid().optional(),
  credit_bundle_id: z.string().optional(),
  featured_listing_id: z.string().uuid().optional(),
  business_package: z.enum(["starter", "growth", "premium"]).optional(),
  renewal_listing_id: z.string().uuid().optional(),
});

export async function POST(request: NextRequest) {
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
    const message = error instanceof Error ? error.message : "Payment initiation failed";
    const status = error instanceof Error && "statusCode" in error
      ? (error as { statusCode: number }).statusCode
      : 502;
    return NextResponse.json({ error: message }, { status });
  }
}