import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { updateReport } from "@/services/admin.service";
import { hasPermission } from "@/lib/permissions";
import { z } from "zod";

const updateReportSchema = z.object({
  status: z.enum(["open", "assigned", "resolved", "dismissed"]).optional(),
  assigned_to: z.string().uuid().nullable().optional(),
  resolution_note: z.string().max(2000).nullable().optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session, "admin:reports:update")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { id } = await params;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const parsed = updateReportSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Validation failed", details: parsed.error.issues }, { status: 422 });
  try {
    await updateReport(session, id, parsed.data);
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}