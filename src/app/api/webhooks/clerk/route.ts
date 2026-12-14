import { type NextRequest, NextResponse } from "next/server";
import { Webhook } from "svix";
import { upsertProfileFromClerk } from "@/services/profile.service";

type ClerkWebhookEvent = {
  type: string;
  data: {
    id: string;
    first_name: string | null;
    last_name: string | null;
    email_addresses: Array<{ email_address: string }>;
    phone_numbers: Array<{ phone_number: string }>;
    image_url: string | null;
  };
};

export async function POST(request: NextRequest) {
  const secret = process.env.CLERK_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Webhook secret not configured" }, { status: 500 });
  }

  const svixId = request.headers.get("svix-id");
  const svixTimestamp = request.headers.get("svix-timestamp");
  const svixSignature = request.headers.get("svix-signature");
  if (!svixId || !svixTimestamp || !svixSignature) {
    return NextResponse.json({ error: "Missing svix headers" }, { status: 400 });
  }

  const payload = await request.text();
  const headers = { "svix-id": svixId, "svix-timestamp": svixTimestamp, "svix-signature": svixSignature };

  const webhook = new Webhook(secret);
  let event: ClerkWebhookEvent;
  try {
    event = webhook.verify(payload, headers) as unknown as ClerkWebhookEvent;
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "user.created" || event.type === "user.updated") {
    try {
      await upsertProfileFromClerk(event.data);
    } catch (error) {
      console.error("Profile upsert failed:", error);
      return NextResponse.json({ error: "Profile sync failed" }, { status: 500 });
    }
  }

  return NextResponse.json({ received: true });
}