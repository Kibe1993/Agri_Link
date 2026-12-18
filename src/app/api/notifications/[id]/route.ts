import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { markNotificationRead, deleteNotification } from "@/services/notification.service";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rateLimited = await enforceRateLimit(request, RATE_LIMIT_CONFIGS.NOTIFICATION_READ.endpoint, RATE_LIMIT_CONFIGS.NOTIFICATION_READ.config);
  if (rateLimited) return rateLimited;

  const { id } = await params;
  try {
    await markNotificationRead(session, id);
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to mark notification read";
    const status = error instanceof Error && "statusCode" in error
      ? (error as { statusCode: number }).statusCode
      : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rateLimited = await enforceRateLimit(request, RATE_LIMIT_CONFIGS.NOTIFICATION_READ.endpoint, RATE_LIMIT_CONFIGS.NOTIFICATION_READ.config);
  if (rateLimited) return rateLimited;

  const { id } = await params;
  try {
    await deleteNotification(session, id);
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete notification";
    const status = error instanceof Error && "statusCode" in error
      ? (error as { statusCode: number }).statusCode
      : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export const dynamic = "force-dynamic";