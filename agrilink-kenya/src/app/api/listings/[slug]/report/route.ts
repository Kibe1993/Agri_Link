import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { getListingBySlug } from "@/services/search.service";
import { z } from "zod";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";

const reportSchema = z.object({
  reason: z.enum([
    "inaccurate_description",
    "prohibited_item",
    "spam_or_fraud",
    "inappropriate_content",
    "price_manipulation",
    "counterfeit_goods",
    "other",
  ]),
  description: z.string().min(10).max(2000),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!session.profile) return NextResponse.json({ error: "Profile required" }, { status: 400 });

  const { slug } = await params;

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Validation failed", details: parsed.error.issues }, { status: 422 });

  try {
    const listing = await getListingBySlug(slug);
    if (!listing) throw new NotFoundError("Listing not found");

    if (listing.seller?.id === session.profile.id) {
      throw new AuthorizationError("Cannot report your own listing", 422);
    }

    const supabase = await getSupabaseAuthenticated();
    const { error } = await supabase.from("report").insert({
      listing_id: listing.id,
      reporter_profile_id: session.profile.id,
      reason: parsed.data.reason,
      description: parsed.data.description,
    });

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json({ error: "You have already reported this listing" }, { status: 409 });
      }
      throw new Error(`Failed to create report: ${error.message}`);
    }

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed";
    const status = error instanceof Error && "statusCode" in error
      ? (error as { statusCode: number }).statusCode
      : 500;
    return NextResponse.json({ error: message }, { status });
  }
}