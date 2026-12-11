import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { getPaymentById } from "@/services/payment.service";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const payment = await getPaymentById(id);
    if (!payment) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }
    if (payment.profile_id !== session.profile?.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ payment }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch payment";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}