import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { createDraft } from "@/services/listing.service";
import { createDraftSchema } from "@/schemas/listing.schema";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

export async function POST(request: NextRequest) {
  const rateLimited = await enforceRateLimit(
    request,
    RATE_LIMIT_CONFIGS.LISTING_CREATE.endpoint,
    RATE_LIMIT_CONFIGS.LISTING_CREATE.config,
  );
  if (rateLimited) return rateLimited;

  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createDraftSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    const listing = await createDraft(session, parsed.data);
    return NextResponse.json({ listing }, { status: 201 });
  } catch (error) {
    const message = safeErrorMessage(error, "Failed to create listing");
    const status = getErrorStatusCode(error, 500);
    return NextResponse.json({ error: message }, { status });
  }
}