import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { decideInstitutionalOffering } from "@/services/moderation.service";
import { hasPermission } from "@/lib/permissions";
import { z } from "zod";

const decisionSchema = z.object({
  decision: z.enum(["approve", "reject", "corrections", "suspend"]),
  reason: z.string().max(500).optional(),
  notes: z.string().max(1000).optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ offeringId: string }> },
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session, "moderation:decide")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { offeringId } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = decisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    await decideInstitutionalOffering(session, offeringId, parsed.data);
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Decision failed";
    const status = error instanceof Error && "statusCode" in error
      ? (error as { statusCode: number }).statusCode
      : 500;
    return NextResponse.json({ error: message }, { status });
  }
}