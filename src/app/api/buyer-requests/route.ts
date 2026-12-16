import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { createBuyerRequest, getMyBuyerRequests } from "@/services/buyer-request.service";
import { createBuyerRequestSchema } from "@/schemas/buyer-request.schema";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const requests = await getMyBuyerRequests(session);
    return NextResponse.json({ requests }, { status: 200 });
  } catch (error) {
    const status = getErrorStatusCode(error);
    const message = safeErrorMessage(error, "Failed to fetch buyer requests");
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rateLimited = await enforceRateLimit(request, RATE_LIMIT_CONFIGS.OFFERING_CREATE.endpoint, RATE_LIMIT_CONFIGS.OFFERING_CREATE.config);
  if (rateLimited) return rateLimited;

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
    const status = getErrorStatusCode(error);
    const message = safeErrorMessage(error, "Failed to create buyer request");
    return NextResponse.json({ error: message }, { status });
  }
}