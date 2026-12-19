import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { confirmMediaUpload } from "@/services/media.service";
import { confirmUploadSchema } from "@/schemas/media.schema";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

export async function POST(request: NextRequest): Promise<NextResponse> {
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

  const parsed = confirmUploadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    console.info("[media-confirm] Request", {
      userId: session.clerkUserId,
      entityType: parsed.data.entity.entity_type,
      entityId: parsed.data.entity.entity_id,
      storagePath: parsed.data.storage_path,
    });
    const asset = await confirmMediaUpload(
      session,
      { entityType: parsed.data.entity.entity_type, entityId: parsed.data.entity.entity_id },
      parsed.data.storage_path,
    );
    console.info("[media-confirm] Verified", {
      storagePath: parsed.data.storage_path,
      assetId: asset.id,
      mimeType: asset.mimeType,
    });
    return NextResponse.json({ asset }, { status: 201 });
  } catch (error) {
    console.error("[media-confirm] Failed", {
      storagePath: parsed.data.storage_path,
      error: error instanceof Error ? error.message : String(error),
    });
    const status = getErrorStatusCode(error);
    const message = safeErrorMessage(error, "Failed to confirm upload");
    return NextResponse.json({ error: message }, { status });
  }
}