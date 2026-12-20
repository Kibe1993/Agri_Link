import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> },
) {
  const { username } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.profile?.username !== username) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const publicationState = searchParams.get("publication_state");
  const paymentState = searchParams.get("payment_state");

  try {
    const supabase = await getSupabaseAuthenticated();
    let query = supabase
      .from("listing")
      .select("id, title, slug, price, currency, status, publication_state, payment_state, entitlement_state, verification_state, moderation_status, commercial_classification, commercial_bracket_id, created_at, updated_at")
      .eq("seller_profile_id", session.profile!.id)
      .is("deleted_at", null)
      .order("created_at", { ascending: false });

    if (publicationState) query = query.eq("publication_state", publicationState as "draft" | "unpublished" | "published" | "paused" | "expired");
    if (paymentState) query = query.eq("payment_state", paymentState as "unpaid" | "pending" | "paid" | "failed" | "refunded" | "reversed");

    const { data, error } = await query;
    if (error) throw new Error(`Failed to fetch posts: ${error.message}`);

    return NextResponse.json({ posts: data ?? [] });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to fetch posts");
    return NextResponse.json({ error: message }, { status });
  }
}