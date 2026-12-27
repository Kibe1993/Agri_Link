import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

/**
 * GET /api/profile/me/listings
 *
 * Returns the authenticated user's own listings, resolved by Clerk user ID.
 * No username required.  Works for users who have not yet set a Clerk
 * username (e.g. admin accounts).
 *
 * Query params:
 *   - publication_state: draft | unpublished | published | paused | expired
 *   - payment_state: unpaid | pending | paid | failed | refunded | reversed
 *
 * Response shape: { posts: ListingRow[] }
 */
export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!session.profile) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  const publicationState = searchParams.get("publication_state");
  const paymentState = searchParams.get("payment_state");

  try {
    const supabase = await getSupabaseAuthenticated();
    let query = supabase
      .from("listing")
      .select(
        "id, title, slug, price, currency, status, publication_state, payment_state, entitlement_state, verification_state, moderation_status, commercial_classification, commercial_bracket_id, created_at, updated_at",
      )
      .eq("seller_profile_id", session.profile.id)
      .is("deleted_at", null)
      .order("created_at", { ascending: false });

    if (publicationState) {
      query = query.eq("publication_state", publicationState as "draft" | "unpublished" | "published" | "paused" | "expired");
    }
    if (paymentState) {
      query = query.eq("payment_state", paymentState as "unpaid" | "pending" | "paid" | "failed" | "refunded" | "reversed");
    }

    const { data, error } = await query;
    if (error) throw new Error(`Failed to fetch listings: ${error.message}`);

    // L-09 fix: return bare array, not { posts: [...] } — mobile expects ListingSummary[].
    return NextResponse.json(data ?? []);
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to fetch listings");
    return NextResponse.json({ error: message }, { status });
  }
}