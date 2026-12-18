import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { completeSimplifiedOnboarding } from "@/services/onboarding.service";
import { simplifiedOnboardingSchema } from "@/schemas/unified-profile.schema";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rateLimited = await enforceRateLimit(request, RATE_LIMIT_CONFIGS.ONBOARDING_SUBMIT.endpoint, RATE_LIMIT_CONFIGS.ONBOARDING_SUBMIT.config);
  if (rateLimited) return rateLimited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = simplifiedOnboardingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.issues }, { status: 422 });
  }

  try {
    const result = await completeSimplifiedOnboarding(session.clerkUserId, parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to complete onboarding");
    return NextResponse.json({ error: message }, { status });
  }
}