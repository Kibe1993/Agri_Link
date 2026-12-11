import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { createBuyerRequest, getMyBuyerRequests } from "@/services/buyer-request.service";
import { createBuyerRequestSchema } from "@/schemas/buyer-request.schema";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const requests = await getMyBuyerRequests(session);
    return NextResponse.json({ requests }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch buyer requests";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createBuyerRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    const buyerRequest = await createBuyerRequest(session, parsed.data);
    return NextResponse.json({ request: buyerRequest }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create buyer request";
    const status = error instanceof Error && "statusCode" in error
      ? (error as { statusCode: number }).statusCode
      : 500;
    return NextResponse.json({ error: message }, { status });
  }
}