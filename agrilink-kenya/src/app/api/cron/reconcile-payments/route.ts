import { type NextRequest, NextResponse } from "next/server";
import { getPendingPaymentsOlderThan, reconcilePayment } from "@/services/payment.service";

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const pendingPayments = await getPendingPaymentsOlderThan(5);
    const results: Array<{ paymentId: string; reconciled: boolean }> = [];

    for (const payment of pendingPayments) {
      try {
        await reconcilePayment(payment.id);
        results.push({ paymentId: payment.id, reconciled: true });
      } catch {
        results.push({ paymentId: payment.id, reconciled: false });
      }
    }

    return NextResponse.json({ reconciled: results.length, results }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Reconciliation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}