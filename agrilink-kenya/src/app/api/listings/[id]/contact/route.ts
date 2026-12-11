import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { recordContactEvent } from "@/services/favorite.service";
import { z } from "zod";

const contactSchema = z.object({
  contact_method: z.enum(["telephone", "whatsapp"]),
  visitor_identifier: z.string().min(1).max(200),
});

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
    const session = await getSession();
    const buyerProfileId = session?.profile?.id;
    await recordContactEvent(id, parsed.data.contact_method, parsed.data.visitor_identifier, buyerProfileId);
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to record contact event";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}