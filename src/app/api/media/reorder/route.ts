import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { reorderMedia } from "@/services/media.service";
import { reorderSchema } from "@/schemas/media.schema";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

export async function PATCH(request: NextRequest): Promise<NextResponse> {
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = reorderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    await reorderMedia(
      session,
      { entityType: parsed.data.entity.entity_type, entityId: parsed.data.entity.entity_id },
      parsed.data.ordered_media_ids,
    );
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    const status = getErrorStatusCode(error);
    const message = safeErrorMessage(error, "Failed to reorder media");
    return NextResponse.json({ error: message }, { status });
  }
}