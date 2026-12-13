import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { getAdminAuditLog } from "@/services/admin.service";
import { hasPermission } from "@/lib/permissions";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session, "admin:audit:read")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const url = new URL(request.url);
  const limit = parseInt(url.searchParams.get("limit") ?? "100", 10) || 100;
  try {
    const log = await getAdminAuditLog(limit);
    return NextResponse.json(log, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}