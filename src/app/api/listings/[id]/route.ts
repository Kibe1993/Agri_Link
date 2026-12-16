import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { updateListing, getListingById, deleteListing } from "@/services/listing.service";
import { updateListingSchema } from "@/schemas/listing.schema";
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
    const listing = await getListingById(session, id);
    return NextResponse.json({ listing }, { status: 200 });
  } catch (error) {
    const status = getErrorStatusCode(error);
    const message = safeErrorMessage(error, "Failed to fetch listing");
    return NextResponse.json({ error: message }, { status });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rateLimited = await enforceRateLimit(request, RATE_LIMIT_CONFIGS.LISTING_CREATE.endpoint, RATE_LIMIT_CONFIGS.LISTING_CREATE.config);
  if (rateLimited) return rateLimited;

  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = updateListingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    const listing = await updateListing(session, id, parsed.data);
    return NextResponse.json({ listing }, { status: 200 });
  } catch (error) {
    const status = getErrorStatusCode(error);
    const message = safeErrorMessage(error, "Failed to update listing");
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    await deleteListing(session, id);
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    const status = getErrorStatusCode(error);
    const message = safeErrorMessage(error, "Failed to delete listing");
    return NextResponse.json({ error: message }, { status });
  }
}