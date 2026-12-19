import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { classifyListing, persistClassification, detectMaterialChange } from "@/services/commercial-classification.service";
import { getTokenRate } from "@/services/pricing-bracket.service";
import { reclassifySchema } from "@/schemas/commercial-classification.schema";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = reclassifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.issues }, { status: 422 });
  }

  try {
    const supabase = await getSupabaseAuthenticated();
    const { data: existing, error: fetchError } = await supabase
      .from("listing")
      .select("id, seller_profile_id, category_id, title, description, commercial_classification, commercial_bracket_id")
      .eq("id", id)
      .maybeSingle();

    if (fetchError || !existing) throw new NotFoundError("Listing not found");
    const listing = existing as {
      id: string;
      seller_profile_id: string;
      category_id: string;
      title: string;
      description: string | null;
      commercial_classification: boolean | null;
      commercial_bracket_id: string | null;
    };

    if (listing.seller_profile_id !== session.profile?.id) {
      throw new AuthorizationError("You do not own this listing", 403);
    }

    const wasCommercial = listing.commercial_classification === true;
    const change = detectMaterialChange(
      { category_id: listing.category_id, title: listing.title, description: listing.description },
      { category_id: parsed.data.category_id, title: parsed.data.title, description: parsed.data.description ?? null },
    );

    if (!change.isMaterial) {
      return NextResponse.json({ reclassified: false, reason: "No material change detected" });
    }

    const classification = await classifyListing(parsed.data.category_id, parsed.data.activity, {
      title: parsed.data.title,
      description: parsed.data.description ?? undefined,
    });

    if (wasCommercial && !classification.isCommercial) {
      return NextResponse.json(
        { error: "Cannot change a commercial listing to a community/free category" },
        { status: 422 },
      );
    }

    await persistClassification(listing.id, classification, parsed.data.activity);

    let newCost: { tokenRate: number; currency: string } | null = null;
    let rechargeRequired = false;
    if (classification.isCommercial && classification.bracket && classification.bracket.id !== listing.commercial_bracket_id) {
      const rate = await getTokenRate(classification.bracket.id, parsed.data.activity);
      newCost = { tokenRate: rate.tokenRate, currency: rate.currency };
      rechargeRequired = rate.tokenRate > 0;
    }

    return NextResponse.json({
      reclassified: true,
      classification,
      newCost,
      rechargeRequired,
      changedFields: change.changedFields,
    });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to reclassify listing");
    return NextResponse.json({ error: message }, { status });
  }
}