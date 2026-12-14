import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { updateBuyerRequest, deleteBuyerRequest } from "@/services/buyer-request.service";
import { updateBuyerRequestSchema } from "@/schemas/buyer-request.schema";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = updateBuyerRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    const buyerRequest = await updateBuyerRequest(session, id, parsed.data);
    return NextResponse.json({ request: buyerRequest }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update buyer request";
    const status = error instanceof Error && "statusCode" in error
      ? (error as { statusCode: number }).statusCode
      : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  try {
    await deleteBuyerRequest(session, id);
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete buyer request";
    const status = error instanceof Error && "statusCode" in error
      ? (error as { statusCode: number }).statusCode
      : 500;
    return NextResponse.json({ error: message }, { status });
  }
}