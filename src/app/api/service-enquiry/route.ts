import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { createEnquiry } from "@/services/service-enquiry.service";
import { createServiceEnquirySchema } from "@/schemas/service-enquiry.schema";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";
import { getSupabasePublic } from "@/lib/supabase/public";

export async function POST(request: NextRequest): Promise<NextResponse> {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rateLimited = await enforceRateLimit(
    request,
    RATE_LIMIT_CONFIGS.CONTACT.endpoint,
    RATE_LIMIT_CONFIGS.CONTACT.config,
  );
  if (rateLimited) return rateLimited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createServiceEnquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    const supabase = await getSupabasePublic();
    const { data: offering } = await supabase
      .from("service_offering")
      .select("id, title, description, pricing_model, price")
      .eq("id", parsed.data.service_offering_id)
      .eq("status", "active")
      .eq("moderation_status", "approved")
      .maybeSingle();

    if (!offering) {
      return NextResponse.json({ error: "Service offering not found or not available" }, { status: 404 });
    }

    const enquiry = await createEnquiry(session, parsed.data);
    return NextResponse.json({ enquiry, service: offering }, { status: 201 });
  } catch (error) {
    const status = getErrorStatusCode(error);
    const message = safeErrorMessage(error, "Failed to create service enquiry");
    return NextResponse.json({ error: message }, { status });
  }
}