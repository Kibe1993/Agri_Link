import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { reviewSubmissionAdmin } from "@/services/admin-verification.service";
import { hasPermission } from "@/lib/permissions";
import { z } from "zod";

const reviewSchema = z.object({
  decision: z.enum(["approved", "rejected", "corrections_requested"]),
  notes: z.string().max(1000).optional(),
  corrections_note: z.string().max(2000).optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session, "admin:verification:decide")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    await reviewSubmissionAdmin(session, id, parsed.data);
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Review failed";
    const status = error instanceof Error && "statusCode" in error
      ? (error as { statusCode: number }).statusCode
      : 500;
    return NextResponse.json({ error: message }, { status });
  }
}