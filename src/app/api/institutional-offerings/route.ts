import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { createInstitutionalOffering } from "@/services/institutional-offering.service";
import { createInstitutionalOfferingSchema } from "@/schemas/institutional-offering.schema";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

export async function POST(request: NextRequest): Promise<NextResponse> {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rateLimited = await enforceRateLimit(
    request,
    RATE_LIMIT_CONFIGS.OFFERING_CREATE.endpoint,
    RATE_LIMIT_CONFIGS.OFFERING_CREATE.config,
  );
  if (rateLimited) return rateLimited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createInstitutionalOfferingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    const offering = await createInstitutionalOffering(session, parsed.data);
    return NextResponse.json({ offering }, { status: 201 });
  } catch (error) {
    const status = getErrorStatusCode(error);
    const message = safeErrorMessage(error, "Failed to create institutional offering");
    return NextResponse.json({ error: message }, { status });
  }
}