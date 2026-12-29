import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { getPaymentById, reconcilePayment } from "@/services/payment.service";
import type { Payment } from "@/types/payment.types";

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
    let payment = await getPaymentById(id);
    if (!payment) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }
    if (payment.profile_id !== session.profile?.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // If the payment is still pending, try to reconcile with Daraja directly.
    // The callback may not have arrived (sandbox unreliable, production
    // network hiccup). Reconcile after just 5 seconds — in production the
    // callback typically arrives within 2-3 seconds, so this is a fast
    // fallback that prevents the polling loop from spinning indefinitely.
    if (payment.status === "pending") {
      const createdAt = new Date(payment.created_at).getTime();
      const ageMs = Date.now() - createdAt;
      if (ageMs > 5_000) {
        await reconcilePayment(id).catch(() => {});
        // Re-fetch after reconciliation
        const refreshed = await getPaymentById(id);
        if (refreshed) payment = refreshed;
      }
    }

    return NextResponse.json({ payment }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch payment";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}