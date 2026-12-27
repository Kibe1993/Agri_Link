import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { getProfileOverview } from "@/services/unified-profile.service";
import { getPublicProfile } from "@/services/unified-profile.service";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

/** M7: GET /api/profile/[username]/overview — returns profile overview
 * For the authenticated user viewing their own profile, returns full overview
 * with credit balance, subscription, payment stats. For other users, returns
 * public overview only. */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ username: string }> },
) {
  const { username } = await params;
  const session = await getSession();

  if (!session?.profile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const isOwner = session.profile.username === username;

  try {
    if (isOwner) {
      const overview = await getProfileOverview(session, session.profile.id, true);
      return NextResponse.json({ overview });
    }
    // For non-owner, return public profile
    const publicProfile = await getPublicProfile(username);
    return NextResponse.json({ overview: publicProfile });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to fetch profile overview");
    return NextResponse.json({ error: message }, { status });
  }
}

export const dynamic = "force-dynamic";