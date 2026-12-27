import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

/**
 * GET /api/profile/[username]/verification
 * Returns the authenticated user's verification submissions.
 */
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
    const supabase = await getSupabaseAuthenticated();
    const { data, error } = await supabase
      .from("verification_submission")
      .select("*")
      .eq("submitted_by_profile_id", session.profile!.id)
      .order("created_at", { ascending: false });

    if (error) throw new Error(`Failed to fetch verification submissions: ${error.message}`);

    return NextResponse.json({ submissions: data ?? [] });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to fetch verification submissions");
    return NextResponse.json({ error: message }, { status });
  }
}