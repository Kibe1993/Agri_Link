import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { completeListingContextOnboarding } from "@/services/onboarding.service";
import { listingContextOnboardingSchema } from "@/schemas/unified-profile.schema";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";

export async function POST(request: NextRequest) {
  const tag = "[onboarding/listing-context]";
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

  const parsed = listingContextOnboardingSchema.safeParse(body);
  if (!parsed.success) {
    console.log(`${tag} 422 — validation failed`, JSON.stringify(parsed.error.issues));
    return NextResponse.json({ error: "Validation failed", details: parsed.error.issues }, { status: 422 });
  }

  console.log(`${tag} request ok — clerkUserId=${session.clerkUserId}, activities=${JSON.stringify(parsed.data.activities)}`);

  try {
    const result = await completeListingContextOnboarding(session.clerkUserId, parsed.data, session);
    console.log(`${tag} 200 — success, profileId=${result.profileId}`);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error(`${tag} FAILED —`, error);
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to complete listing-context onboarding");
    return NextResponse.json({ error: message }, { status });
  }
}