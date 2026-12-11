import { type NextRequest, NextResponse } from "next/server";
import { hasValidClerkPublishableKey } from "@/lib/clerk-config";
import { completeOnboarding } from "@/services/profile.service";
import { onboardingSchema } from "@/schemas/profile.schema";

export async function POST(request: NextRequest) {
  if (!hasValidClerkPublishableKey) {
    return NextResponse.json({ error: "Authentication is unavailable" }, { status: 503 });
  }

  const { auth } = await import("@clerk/nextjs/server");
  const session = await auth();
  if (!session?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = onboardingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const profile = await completeOnboarding(session.userId, parsed.data);
    return NextResponse.json({ profile }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Onboarding failed";
    const status = message.includes("not found") ? 404 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
