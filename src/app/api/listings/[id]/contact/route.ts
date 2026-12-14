import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { recordContactEvent } from "@/services/favorite.service";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { createHash } from "crypto";
import { z } from "zod";

const contactSchema = z.object({
  contact_method: z.enum(["telephone", "whatsapp"]),
});

function computeVisitorKey(request: NextRequest): string {
  const ip = request.headers.get("x-forwarded-for") ?? request.headers.get("x-real-ip") ?? "unknown";
  const userAgent = request.headers.get("user-agent") ?? "unknown";
  return createHash("sha256").update(`${ip}:${userAgent}`).digest("hex");
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    const supabase = await getSupabaseServiceRole();
    const { data: listing } = await supabase
      .from("listing")
      .select("contact_preferences")
      .eq("id", id)
      .maybeSingle();

    if (!listing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    const preferences = (listing as { contact_preferences: Record<string, boolean> }).contact_preferences;
    if (!preferences[parsed.data.contact_method]) {
      return NextResponse.json({ error: "Seller has not enabled this contact method" }, { status: 403 });
    }

    const session = await getSession();
    const buyerProfileId = session?.profile?.id ?? null;
    const visitorKey = computeVisitorKey(request);

    await recordContactEvent({
      listingId: id,
      contactMethod: parsed.data.contact_method,
      visitorKey,
      buyerProfileId,
    });
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to record contact event";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}