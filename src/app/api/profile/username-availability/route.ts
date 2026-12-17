import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/services/auth.service";
import { checkUsernameAvailability } from "@/services/profile-route.service";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

const querySchema = z.object({
  username: z.string().min(3).max(50).regex(/^[a-z0-9-]+$/, "Username must be lowercase alphanumeric with hyphens"),
});

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const username = searchParams.get("username");
  if (!username) {
    return NextResponse.json({ error: "username query param required" }, { status: 400 });
  }

  const parsed = querySchema.safeParse({ username });
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.issues }, { status: 422 });
  }

  try {
    const result = await checkUsernameAvailability(parsed.data.username);
    return NextResponse.json(result);
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to check username availability");
    return NextResponse.json({ error: message }, { status });
  }
}