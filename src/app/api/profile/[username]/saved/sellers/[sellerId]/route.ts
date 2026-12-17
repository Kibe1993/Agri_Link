import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { toggleSavedSeller } from "@/services/saved-seller.service";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ username: string; sellerId: string }> },
) {
  const { username, sellerId } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.profile?.username !== username) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const result = await toggleSavedSeller(session, sellerId);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to save seller");
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ username: string; sellerId: string }> },
) {
  const { username, sellerId } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.profile?.username !== username) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const result = await toggleSavedSeller(session, sellerId);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to unsave seller");
    return NextResponse.json({ error: message }, { status });
  }
}