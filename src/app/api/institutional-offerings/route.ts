import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { getSupabasePublic } from "@/lib/supabase/public";
import { createInstitutionalOffering } from "@/services/institutional-offering.service";
import { createInstitutionalOfferingSchema } from "@/schemas/institutional-offering.schema";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

/**
 * GET /api/institutional-offerings
 * Returns active institutional offerings for public browsing (no auth required).
 */
export async function GET() {
  try {
    const supabase = await getSupabasePublic();
    const { data } = await supabase
      .from("institutional_offering")
      .select(`
        id,
        title,
        slug,
        description,
        offering_type,
        organisation_id,
        application_method,
        external_application_url,
        loan_amount_min,
        loan_amount_max,
        interest_rate_min,
        interest_rate_max
      `)
      .eq("status", "active")
      .eq("moderation_status", "approved")
      .order("created_at", { ascending: false })
      .limit(24);

    return NextResponse.json({ offerings: data ?? [] }, { status: 200 });
  } catch (error) {
    const message = safeErrorMessage(error, "Failed to fetch institutional offerings");
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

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