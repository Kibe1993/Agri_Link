import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/services/auth.service";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";

const notificationPreferencesSchema = z.record(z.string(), z.boolean());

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
      .from("profile")
      .select("notification_preferences")
      .eq("clerk_user_id", session.clerkUserId)
      .maybeSingle();

    if (error) throw new Error(error.message);

    const prefs = (data as { notification_preferences?: Record<string, boolean> | null } | null)
      ?.notification_preferences ?? {};

    return NextResponse.json({ preferences: prefs });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to fetch notification preferences");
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

  const rateLimited = await enforceRateLimit(
    request,
    RATE_LIMIT_CONFIGS.PROFILE_SETTINGS_UPDATE.endpoint,
    RATE_LIMIT_CONFIGS.PROFILE_SETTINGS_UPDATE.config,
  );
  if (rateLimited) return rateLimited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = notificationPreferencesSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    const supabase = await getSupabaseAuthenticated();
    const { data, error } = await supabase
      .from("profile")
      .update({ notification_preferences: parsed.data })
      .eq("clerk_user_id", session.clerkUserId)
      .select("notification_preferences")
      .single();

    if (error) throw new Error(error.message);

    const prefs = (data as { notification_preferences?: Record<string, boolean> | null } | null)
      ?.notification_preferences ?? {};

    return NextResponse.json({ preferences: prefs });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to update notification preferences");
    return NextResponse.json({ error: message }, { status });
  }
}