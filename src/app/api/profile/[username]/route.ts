import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { resolveProfileRoute, checkUsernameAvailability } from "@/services/profile-route.service";
import { getProfileOverview } from "@/services/unified-profile.service";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ username: string }> },
) {
  const { username } = await params;
  const session = await getSession();

  try {
    const routeResult = await resolveProfileRoute(username, session);

    if (routeResult.isOwner && session) {
      const overview = await getProfileOverview(session, routeResult.profile.id, true);
      return NextResponse.json({ profile: overview, viewMode: "owner" });
    }

    return NextResponse.json(routeResult);
  } catch (error) {
    const status = getErrorStatusCode(error, 404);
    const message = safeErrorMessage(error, "Profile not found");
    return NextResponse.json({ error: message }, { status });
  }
}

export async function HEAD(
  _request: NextRequest,
  { params }: { params: Promise<{ username: string }> },
) {
  const { username } = await params;
  const result = await checkUsernameAvailability(username);
  return NextResponse.json(result, { status: result.available ? 200 : 409 });
}