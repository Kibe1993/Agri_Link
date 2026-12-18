import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { completeSimplifiedOnboarding } from "@/services/onboarding.service";
import { simplifiedOnboardingSchema } from "@/schemas/unified-profile.schema";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";

export async function POST(request: NextRequest) {
  const tag = "[onboarding/simplified]";
  const session = await getSession();
  if (!session) {
    console.log(`${tag} 401 — no session`);
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rateLimited = await enforceRateLimit(request, RATE_LIMIT_CONFIGS.ONBOARDING_SUBMIT.endpoint, RATE_LIMIT_CONFIGS.ONBOARDING_SUBMIT.config);
  if (rateLimited) {
    console.log(`${tag} 429 — rate limited`);
    return rateLimited;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    console.log(`${tag} 400 — invalid JSON`);
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = simplifiedOnboardingSchema.safeParse(body);
  if (!parsed.success) {
    console.log(`${tag} 422 — validation failed`, JSON.stringify(parsed.error.issues));
    return NextResponse.json({ error: "Validation failed", details: parsed.error.issues }, { status: 422 });
  }

  console.log(`${tag} request ok — clerkUserId=${session.clerkUserId}, first_name="${parsed.data.first_name}"`);

  try {
    const result = await completeSimplifiedOnboarding(session.clerkUserId, parsed.data, session);
    console.log(`${tag} 200 — success, profileId=${result.profileId}`);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error(`${tag} FAILED —`, error);
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to complete onboarding");
    return NextResponse.json({ error: message }, { status });
  }
}