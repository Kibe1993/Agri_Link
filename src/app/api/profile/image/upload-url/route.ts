import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { requestProfileImageUploadUrl } from "@/services/media.service";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";
import { ALLOWED_MIME_TYPES, SIZE_LIMITS } from "@/types/media.types";
import { z } from "zod";

const profileImageUploadSchema = z.object({
  filename: z.string().min(1).max(255),
  mime_type: z.string().min(1),
  size_bytes: z.number().positive(),
}).refine(
  (data) => ALLOWED_MIME_TYPES.image.includes(data.mime_type),
  { message: "Only JPEG, PNG, and WebP images are allowed" },
).refine(
  (data) => data.size_bytes <= SIZE_LIMITS.image,
  { message: "Image size exceeds the 5MB limit" },
);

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

  const parsed = profileImageUploadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    const result = await requestProfileImageUploadUrl(session, {
      filename: parsed.data.filename,
      mimeType: parsed.data.mime_type,
      sizeBytes: parsed.data.size_bytes,
      mediaType: "image",
    });
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const status = getErrorStatusCode(error);
    const message = safeErrorMessage(error, "Failed to create upload URL");
    return NextResponse.json({ error: message }, { status });
  }
}