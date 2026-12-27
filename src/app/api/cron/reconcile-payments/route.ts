import { type NextRequest, NextResponse } from "next/server";
import { getPendingPaymentsOlderThan, reconcilePayment } from "@/services/payment.service";
import { verifyCronAuth } from "@/lib/cron-auth";

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!verifyCronAuth(authHeader, cronSecret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const correlationId = crypto.randomUUID();
  console.log("payment.reconciliation.started", { correlationId });

  try {
    const pendingPayments = await getPendingPaymentsOlderThan(5);
    const results: Array<{ paymentId: string; reconciled: boolean }> = [];

    for (const payment of pendingPayments) {
      try {
        await reconcilePayment(payment.id);
        results.push({ paymentId: payment.id, reconciled: true });
      } catch (error) {
        console.error("payment.reconciliation.stuck", {
          correlationId,
          paymentId: payment.id,
          error: error instanceof Error ? error.message : "unknown",
        });
        results.push({ paymentId: payment.id, reconciled: false });
      }
    }

    console.log("payment.reconciliation.completed", {
      correlationId,
      total: results.length,
      reconciled: results.filter((r) => r.reconciled).length,
    });

    return NextResponse.json({ reconciled: results.length, results }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Reconciliation failed";
    console.error("payment.reconciliation.failed", { correlationId, error: message });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}