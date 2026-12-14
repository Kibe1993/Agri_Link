import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { getModerationQueue } from "@/services/moderation.service";
import { hasPermission } from "@/lib/permissions";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session, "moderation:queue:read")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const url = new URL(request.url);
  const page = parseInt(url.searchParams.get("page") ?? "1", 10) || 1;
  const pageSize = parseInt(url.searchParams.get("pageSize") ?? "20", 10) || 20;

  try {
    const result = await getModerationQueue(page, pageSize);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch queue";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}