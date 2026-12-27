import { NextResponse } from "next/server";
import { getPublicBuyerRequests } from "@/services/buyer-request.service";

/**
 * GET /api/buyer-requests/public
 * Returns active buyer requests for public browsing (no auth required).
 */
export async function GET() {
  try {
    const requests = await getPublicBuyerRequests();
    return NextResponse.json({ requests }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}