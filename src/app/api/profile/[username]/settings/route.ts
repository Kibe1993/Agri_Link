import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { getProfileByClerkId, updateProfileSettings } from "@/services/profile.service";
import { profileSettingsSchema } from "@/schemas/unified-profile.schema";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ username: string }> },
) {
  const { username } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.profile?.username !== username) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const profile = await getProfileByClerkId(session.clerkUserId);
    if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    return NextResponse.json({ profile });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to fetch settings");
    return NextResponse.json({ error: message }, { status });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> },
) {
  const { username } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.profile?.username !== username) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const rateLimited = await enforceRateLimit(request, RATE_LIMIT_CONFIGS.PROFILE_SETTINGS_UPDATE.endpoint, RATE_LIMIT_CONFIGS.PROFILE_SETTINGS_UPDATE.config);
  if (rateLimited) return rateLimited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = profileSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.issues }, { status: 422 });
  }

  try {
    const profile = await updateProfileSettings(session.clerkUserId, parsed.data);
    return NextResponse.json({ profile });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to update settings");
    return NextResponse.json({ error: message }, { status });
  }
}