import { type NextRequest, NextResponse } from "next/server";
import { interpretNaturalLanguage } from "@/services/nl-search.service";
import { nlSearchInputSchema } from "@/schemas/nl-search.schema";
import { getSession } from "@/services/auth.service";
import { success, failure } from "@/lib/errors";
import { logError } from "@/lib/logger";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";

export async function POST(request: NextRequest) {
  const rateLimited = await enforceRateLimit(request, RATE_LIMIT_CONFIGS.SEARCH.endpoint, RATE_LIMIT_CONFIGS.SEARCH.config);
  if (rateLimited) return rateLimited;

  const body = await request.json();
  const parsed = nlSearchInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(failure("validation.failed", "Invalid phrase input"), { status: 422 });
  }

  const session = await getSession();
  const buyerProfileId = session?.profile?.id;

  try {
    const result = await interpretNaturalLanguage(parsed.data.phrase, buyerProfileId);
    return NextResponse.json(success(result), { status: 200 });
  } catch (err) {
    logError("nl.search.interpret_failed", { error: err instanceof Error ? err.message : "unknown" });
    return NextResponse.json(failure("internal.error", "Failed to interpret phrase"), { status: 500 });
  }
}