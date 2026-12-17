import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { deleteMedia, setPrimaryMedia } from "@/services/media.service";
import { setPrimarySchema } from "@/schemas/media.schema";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rateLimited = await enforceRateLimit(
    request,
    RATE_LIMIT_CONFIGS.MEDIA_UPLOAD.endpoint,
    RATE_LIMIT_CONFIGS.MEDIA_UPLOAD.config,
  );
  if (rateLimited) return rateLimited;

  const { id } = await params;

  try {
    await deleteMedia(session, id);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    const status = getErrorStatusCode(error);
    const message = safeErrorMessage(error, "Failed to delete media");
    return NextResponse.json({ error: message }, { status });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rateLimited = await enforceRateLimit(
    request,
    RATE_LIMIT_CONFIGS.MEDIA_UPLOAD.endpoint,
    RATE_LIMIT_CONFIGS.MEDIA_UPLOAD.config,
  );
  if (rateLimited) return rateLimited;

  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = setPrimarySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    await setPrimaryMedia(session, id);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    const status = getErrorStatusCode(error);
    const message = safeErrorMessage(error, "Failed to set primary media");
    return NextResponse.json({ error: message }, { status });
  }
}