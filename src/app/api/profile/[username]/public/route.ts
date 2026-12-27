import { type NextRequest, NextResponse } from "next/server";
import { getPublicProfile } from "@/services/unified-profile.service";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

/** M8: GET /api/profile/[username]/public — returns public profile
 * No auth required. Uses profile_public view (no PII). */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ username: string }> },
) {
  const { username } = await params;

  try {
    const profile = await getPublicProfile(username);
    return NextResponse.json({ profile });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to fetch public profile");
    return NextResponse.json({ error: message }, { status });
  }
}

export const dynamic = "force-dynamic";