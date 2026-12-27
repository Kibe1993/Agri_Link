import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { z } from "zod";

const registerSchema = z.object({
  token: z.string().min(1, "Push token is required"),
});

/** M1: POST /api/notifications/register — registers an Expo push token
 * Stores the token in the profile's notification_preferences JSON field. */
export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.profile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    const supabase = await getSupabaseAuthenticated();
    const { data: current } = await supabase
      .from("profile")
      .select("notification_preferences")
      .eq("id", session.profile.id)
      .maybeSingle();

    const prefs = (current as { notification_preferences: Record<string, unknown> | null } | null)?.notification_preferences ?? {};
    const { error } = await supabase
      .from("profile")
      .update({
        notification_preferences: {
          ...prefs,
          expo_push_token: parsed.data.token,
          push_notifications_enabled: true,
        },
      })
      .eq("id", session.profile.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to register push token";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export const dynamic = "force-dynamic";