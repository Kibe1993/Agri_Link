import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { markSold } from "@/services/listing.service";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  try {
    const listing = await markSold(session, id);
    return NextResponse.json({ listing }, { status: 200 });
  } catch (error) {
    return handleError(error);
  }
}

function handleError(error: unknown) {
  const message = error instanceof Error ? error.message : "Action failed";
  const status = error instanceof Error && "statusCode" in error
    ? (error as { statusCode: number }).statusCode
    : 500;
  return NextResponse.json({ error: message }, { status });
}