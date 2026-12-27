import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { getSupabasePublic } from "@/lib/supabase/public";
import { createServiceOffering } from "@/services/service-offering.service";
import { createServiceOfferingSchema } from "@/schemas/service-offering.schema";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

/**
 * GET /api/service-offerings
 * Returns active service offerings for public browsing (no auth required).
 */
export async function GET() {
  try {
    const supabase = await getSupabasePublic();
    const { data } = await supabase
      .from("service_offering")
      .select(`
        id,
        title,
        slug,
        description,
        pricing_model,
        price,
        category:category_id ( id, name, slug ),
        provider:provider_profile_id ( id, full_name, profile_image_url ),
        service_offering_image!left ( image_url, is_primary, display_order )
      `)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(24);

    return NextResponse.json({ offerings: data ?? [] }, { status: 200 });
  } catch (error) {
    const message = safeErrorMessage(error, "Failed to fetch service offerings");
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

  const parsed = createServiceOfferingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    const offering = await createServiceOffering(session, parsed.data);
    return NextResponse.json({ offering }, { status: 201 });
  } catch (error) {
    const status = getErrorStatusCode(error);
    const message = safeErrorMessage(error, "Failed to create service offering");
    return NextResponse.json({ error: message }, { status });
  }
}