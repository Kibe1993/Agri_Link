import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { updateProfessionalProfile } from "@/services/professional-profile.service";
import { professionalProfileUpdateSchema } from "@/schemas/professional-profile.schema";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

export async function POST(request: NextRequest): Promise<NextResponse> {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rateLimited = await enforceRateLimit(
    request,
    RATE_LIMIT_CONFIGS.LISTING_CREATE.endpoint,
    RATE_LIMIT_CONFIGS.LISTING_CREATE.config,
  );
  if (rateLimited) return rateLimited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = professionalProfileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    const profile = await updateProfessionalProfile(session, parsed.data);
    return NextResponse.json({ profile }, { status: 200 });
  } catch (error) {
    const status = getErrorStatusCode(error);
    const message = safeErrorMessage(error, "Failed to update professional profile");
    return NextResponse.json({ error: message }, { status });
  }
}