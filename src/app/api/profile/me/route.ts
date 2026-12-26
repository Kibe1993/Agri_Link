import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { getProfileOverview } from "@/services/unified-profile.service";
import { updateProfile } from "@/services/profile.service";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";
import { z } from "zod";

/**
 * GET /api/profile/me
 *
 * Returns the authenticated user's own profile overview, resolved by
 * Clerk user ID (not username).  The session self-heals a missing
 * profile row via upsertProfileFromClerk, so this endpoint works for
 * users who have not yet completed onboarding or chosen a username.
 *
 * Response shape mirrors /api/profile/[username] owner view:
 *   { profile: ProfileOverview, viewMode: "owner" }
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
    const overview = await getProfileOverview(session, session.profile.id, true);
    return NextResponse.json({ profile: overview, viewMode: "owner" });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to fetch profile");
    return NextResponse.json({ error: message }, { status });
  }
}

/**
 * Treat empty strings as "not provided" (undefined) so that optional
 * fields with min-length / uuid / email constraints don't reject
 * `""` sent by forms when the user clears a field.
 */
const emptyToUndefined = <T>(schema: z.ZodType<T>) =>
  z.preprocess((val) => (val === "" ? undefined : val), schema);

const meUpdateSchema = z.object({
  full_name: emptyToUndefined(z.string().min(2).optional()),
  phone_number: emptyToUndefined(z.string().min(10).optional().nullable()),
  email: emptyToUndefined(z.string().email().optional().nullable()),
  county_id: emptyToUndefined(z.string().uuid().optional().nullable()),
  locality: emptyToUndefined(z.string().min(1).optional().nullable()),
  profile_image_url: emptyToUndefined(z.string().url().optional().nullable()),
  profile_description: emptyToUndefined(z.string().max(500).optional().nullable()),
  whatsapp_number: emptyToUndefined(z.string().min(10).optional().nullable()),
  agricultural_operating_location: emptyToUndefined(z.string().optional().nullable()),
});

/**
 * PATCH /api/profile/me
 *
 * Updates the authenticated user's own profile, resolved by Clerk user ID.
 * No username required.  Accepts a subset of profile fields.
 *
 * Response shape: { profile: Profile }
 */
export async function PATCH(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = meUpdateSchema.parse(body);

    const updated = await updateProfile(session.clerkUserId, parsed);
    return NextResponse.json({ profile: updated });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to update profile");
    return NextResponse.json({ error: message }, { status });
  }
}