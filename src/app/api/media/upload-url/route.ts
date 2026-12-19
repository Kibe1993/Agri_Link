import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { requestMediaUploadUrl } from "@/services/media.service";
import { uploadUrlRequestSchema } from "@/schemas/media.schema";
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

  const parsed = uploadUrlRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    console.info("[media-upload-url] Request", {
      userId: session.clerkUserId,
      entityType: parsed.data.entity.entity_type,
      entityId: parsed.data.entity.entity_id,
      filename: parsed.data.file.filename,
      mediaType: parsed.data.file.media_type,
      sizeBytes: parsed.data.file.size_bytes,
    });
    const result = await requestMediaUploadUrl(
      session,
      { entityType: parsed.data.entity.entity_type, entityId: parsed.data.entity.entity_id },
      {
        filename: parsed.data.file.filename,
        mimeType: parsed.data.file.mime_type,
        sizeBytes: parsed.data.file.size_bytes,
        mediaType: parsed.data.file.media_type,
        durationSeconds: parsed.data.file.duration_seconds,
        width: parsed.data.file.width,
        height: parsed.data.file.height,
      },
    );
    console.info("[media-upload-url] Issued", {
      storagePath: result.storagePath,
      uploadMethod: result.uploadMethod,
    });
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("[media-upload-url] Failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    const status = getErrorStatusCode(error);
    const message = safeErrorMessage(error, "Failed to create upload URL");
    return NextResponse.json({ error: message }, { status });
  }
}