import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { getUnreadNotificationCount } from "@/services/notification.service";

/** M3: GET /api/notifications/unread-count — returns unread notification count */
export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const count = await getUnreadNotificationCount(session);
    return NextResponse.json({ count });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch unread count";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export const dynamic = "force-dynamic";