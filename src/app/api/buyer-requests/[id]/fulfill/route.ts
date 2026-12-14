import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { fulfillBuyerRequest } from "@/services/buyer-request.service";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  try {
    const buyerRequest = await fulfillBuyerRequest(session, id);
    return NextResponse.json({ request: buyerRequest }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Action failed";
    const status = error instanceof Error && "statusCode" in error
      ? (error as { statusCode: number }).statusCode
      : 500;
    return NextResponse.json({ error: message }, { status });
  }
}