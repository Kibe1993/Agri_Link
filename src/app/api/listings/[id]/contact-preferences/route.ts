import { type NextRequest, NextResponse } from "next/server";
import { getSupabasePublic } from "@/lib/supabase/public";

/** M9: GET /api/listings/[id]/contact-preferences — returns contact preferences
 * for a listing. Public access — only returns boolean flags (telephone, whatsapp),
 * no PII. Only active listings expose contact preferences. */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  try {
    const supabase = await getSupabasePublic();
    const { data, error } = await supabase
      .from("listing")
      .select("contact_preferences, status, moderation_status")
      .eq("id", id)
      .eq("status", "active")
      .eq("moderation_status", "approved")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    const contactPreferences = (data as unknown as { contact_preferences: { telephone: boolean; whatsapp: boolean } | null }).contact_preferences;
    return NextResponse.json({
      telephone: contactPreferences?.telephone ?? false,
      whatsapp: contactPreferences?.whatsapp ?? false,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch contact preferences";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export const dynamic = "force-dynamic";