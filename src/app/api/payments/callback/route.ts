import { type NextRequest, NextResponse } from "next/server";
import { processCallback } from "@/services/payment.service";

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const firstIp = forwarded.split(",")[0];
    return firstIp ? firstIp.trim() : "unknown";
  }
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp;
  return "unknown";
}

export async function POST(request: NextRequest) {
  const clientIp = getClientIp(request);
  const allowlist = process.env.DARAJA_CALLBACK_IP_ALLOWLIST;
  const isProduction = process.env.DARAJA_ENVIRONMENT === "production";

  if (allowlist) {
    const allowedIps = allowlist.split(",").map((ip) => ip.trim());
    if (!allowedIps.includes(clientIp)) {
      console.error("payment.callback.ip_rejected", { ip: clientIp });
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  } else if (isProduction) {
    console.error("payment.callback.no_ip_allowlist_in_production", { ip: clientIp });
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  } else {
    console.warn("payment.callback.no_ip_allowlist", { ip: clientIp });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  try {
    await processCallback(body);
  } catch (error) {
    console.error("payment.callback.failed", {
      ip: clientIp,
      error: error instanceof Error ? error.message : "unknown",
    });
  }

  return NextResponse.json({ received: true }, { status: 200 });
}