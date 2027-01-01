import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { classifyListing } from "@/services/commercial-classification.service";
import { getTokenRate } from "@/services/pricing-bracket.service";
import { getCredits } from "@/services/credit.service";
import { getActiveSubscription } from "@/services/subscription.service";

import { classificationPreviewSchema } from "@/schemas/commercial-classification.schema";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = classificationPreviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.issues }, { status: 422 });
  }

  try {
    const { category_id, activity, title, description } = parsed.data;

    const classification = await classifyListing(category_id, activity, {
      title,
      description,
    });

    let tokenRate = 0;
    let creditCost = 0;
    let currency = "KES";
    let cost = 0;
    if (classification.isCommercial && classification.bracket) {
      const rate = await getTokenRate(classification.bracket.id, activity);
      tokenRate = rate.tokenRate;
      creditCost = rate.creditCost;
      currency = rate.currency;
      cost = rate.tokenRate;
    }

    const credits = await getCredits(session);
    const activeSubscription = session.profile
      ? await getActiveSubscription(session.profile.id).catch(() => null)
      : null;
    const subscriptionActive = activeSubscription !== null;

    return NextResponse.json({
      isCommercial: classification.isCommercial,
      bracket: classification.bracket,
      tokenRate,
      creditCost,
      currency,
      cost,
      entitlementApplies: classification.isCommercial,
      creditsAvailable: credits.totalRemaining,
      subscriptionActive,
      reason: classification.reason,
      source: classification.source,
    });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to preview classification");
    return NextResponse.json({ error: message }, { status });
  }
}