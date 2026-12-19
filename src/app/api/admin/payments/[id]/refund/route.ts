import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/services/auth.service";
import { refundPayment } from "@/services/payment.service";
import { hasPermission } from "@/lib/permissions";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

const refundSchema = z.object({
  reason: z.string().min(3, "Reason must be at least 3 characters").max(500),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session, "admin:payments:manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!session.profile) {
    return NextResponse.json({ error: "Profile required" }, { status: 400 });
  }

  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = refundSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    const result = await refundPayment(id, parsed.data.reason, session.profile.id);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to refund payment");
    return NextResponse.json({ error: message }, { status });
  }
}