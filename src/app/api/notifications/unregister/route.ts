import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";

/** M2: POST /api/notifications/unregister — removes the Expo push token */
export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.profile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = await getSupabaseAuthenticated();
    const { data: current } = await supabase
      .from("profile")
      .select("notification_preferences")
      .eq("id", session.profile.id)
      .maybeSingle();

    const prefs = (current as { notification_preferences: Record<string, unknown> | null } | null)?.notification_preferences ?? {};
    const { expo_push_token: _removed, push_notifications_enabled: _disabled, ...rest } = prefs;
    const { error } = await supabase
      .from("profile")
      .update({
        notification_preferences: {
          ...rest,
          push_notifications_enabled: false,
        },
      })
      .eq("id", session.profile.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to unregister push token";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export const dynamic = "force-dynamic";