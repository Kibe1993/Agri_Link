import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { recordListingView } from "@/services/favorite.service";
import { z } from "zod";

const viewSchema = z.object({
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

  const parsed = viewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    const session = await getSession();
    const viewerProfileId = session?.profile?.id;
    await recordListingView(id, parsed.data.visitor_identifier, viewerProfileId);
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to record view";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}