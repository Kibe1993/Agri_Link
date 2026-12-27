import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { getSupabasePublic } from "@/lib/supabase/public";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";
import type { CreditPackage } from "@/types/payment.types";

/**
 * Returns the credit packages the authenticated user is eligible to purchase.
 *
 * Eligibility is resolved server-side via the `resolve_credit_rules` RPC using
 * the user's `marketplace_participation_categories` — the same logic the
 * payment service applies at initiation (payment.service.ts). This keeps the
 * bracket gate authoritative on the backend; the mobile client only renders
 * what the server permits, and a forged `credit_package_id` is still rejected
 * with 403 inside `initiatePayment`.
 */
export async function GET(_request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!session.profile) {
    return NextResponse.json({ error: "Profile required" }, { status: 400 });
  }

  try {
    const categories = session.profile.marketplace_participation_categories;
    const rulesSupabase = await getSupabaseServiceRole();
    const { data: applicableRules, error: rulesError } = await rulesSupabase.rpc(
      "resolve_credit_rules",
      { p_participation_categories: categories },
    );
    if (rulesError) {
      throw new Error(`Failed to resolve credit package eligibility: ${rulesError.message}`);
    }

    const eligibleBracketIds = (
      (applicableRules as unknown as { bracket_id: string }[] | null) ?? []
    ).map((rule) => rule.bracket_id);

    if (eligibleBracketIds.length === 0) {
      return NextResponse.json({ packages: [] });
    }

    const supabase = await getSupabasePublic();
    const { data, error } = await supabase
      .from("credit_package")
      .select("*")
      .eq("is_active", true)
      .in("bracket_id", eligibleBracketIds)
      .order("sort_order", { ascending: true });

    if (error) throw new Error(`Failed to load credit packages: ${error.message}`);

    return NextResponse.json({ packages: (data as CreditPackage[] | null) ?? [] });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to fetch credit packages");
    return NextResponse.json({ error: message }, { status });
  }
}