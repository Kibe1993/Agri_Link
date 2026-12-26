import { NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { getCreditBalance } from "@/services/credit.service";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

/**
 * GET /api/profile/me/credits/balance
 *
 * Returns the authenticated user's credit balance, resolved by
 * Clerk user ID (not username).  No username path parameter required.
 *
 * Response shape: { totalRemaining: number }
 */
export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!session.profile) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }

  try {
    const totalRemaining = await getCreditBalance(session);
    return NextResponse.json({ totalRemaining });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to fetch credit balance");
    return NextResponse.json({ error: message }, { status });
  }
}