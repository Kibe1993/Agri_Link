import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { requestUploadUrl, confirmUpload } from "@/services/storage.service";
import { getListingImages } from "@/services/listing.service";
import { fileMetadataSchema } from "@/schemas/listing.schema";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const images = await getListingImages(id);
    return NextResponse.json({ images }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch images";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rateLimited = await enforceRateLimit(request, RATE_LIMIT_CONFIGS.IMAGE_UPLOAD.endpoint, RATE_LIMIT_CONFIGS.IMAGE_UPLOAD.config);
  if (rateLimited) return rateLimited;

  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = fileMetadataSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    const result = await requestUploadUrl(session, id, parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const status = getErrorStatusCode(error);
    const message = safeErrorMessage(error, "Failed to create upload URL");
    return NextResponse.json({ error: message }, { status });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const bodyObj = body as { storage_path?: string };
  if (!bodyObj.storage_path || typeof bodyObj.storage_path !== "string") {
    return NextResponse.json({ error: "storage_path is required" }, { status: 422 });
  }

  try {
    const image = await confirmUpload(session, id, bodyObj.storage_path);
    return NextResponse.json({ image }, { status: 201 });
  } catch (error) {
    const status = getErrorStatusCode(error);
    const message = safeErrorMessage(error, "Failed to confirm upload");
    return NextResponse.json({ error: message }, { status });
  }
}