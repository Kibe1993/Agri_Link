import { type NextRequest, NextResponse } from "next/server";
import { processCallback } from "@/services/payment.service";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  try {
    await processCallback(body);
  } catch {
    // Log internally but always return 200 to prevent Daraja retries
  }

  return NextResponse.json({ received: true }, { status: 200 });
}