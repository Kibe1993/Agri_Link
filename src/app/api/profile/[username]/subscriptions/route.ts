import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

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
      .from("subscription")
      .select("*")
      .eq("profile_id", session.profile!.id)
      .order("created_at", { ascending: false });

    if (error) throw new Error(`Failed to fetch subscriptions: ${error.message}`);

    return NextResponse.json({ subscriptions: data ?? [] });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to fetch subscriptions");
    return NextResponse.json({ error: message }, { status });
  }
}