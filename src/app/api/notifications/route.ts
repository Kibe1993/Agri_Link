import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { getNotifications, markAllNotificationsRead } from "@/services/notification.service";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rateLimited = await enforceRateLimit(request, RATE_LIMIT_CONFIGS.NOTIFICATION_READ.endpoint, RATE_LIMIT_CONFIGS.NOTIFICATION_READ.config);
  if (rateLimited) return rateLimited;

  try {
    const page = Number(request.nextUrl.searchParams.get("page") ?? "1");
    const pageSize = Number(request.nextUrl.searchParams.get("pageSize") ?? "50");
    const notifications = await getNotifications(session, page, pageSize);
    const hasMore = notifications.length === pageSize;
    return NextResponse.json({ notifications, total: notifications.length, hasMore }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch notifications";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rateLimited = await enforceRateLimit(request, RATE_LIMIT_CONFIGS.NOTIFICATION_READ.endpoint, RATE_LIMIT_CONFIGS.NOTIFICATION_READ.config);
  if (rateLimited) return rateLimited;

  try {
    await markAllNotificationsRead(session);
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to mark notifications read";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export const dynamic = "force-dynamic";