import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { deleteAccount } from "@/services/account.service";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { z } from "zod";

const deleteAccountSchema = z.object({
  confirm: z.literal("DELETE"),
});

export async function POST(request: NextRequest): Promise<NextResponse> {
  const rateLimited = await enforceRateLimit(request, RATE_LIMIT_CONFIGS.ACCOUNT_DELETE.endpoint, RATE_LIMIT_CONFIGS.ACCOUNT_DELETE.config);
  if (rateLimited) return rateLimited;

  const session = await getSession();
  if (!session?.profile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = deleteAccountSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Confirmation required. Send { confirm: \"DELETE\" } to proceed." }, { status: 400 });
  }

  let result;
  try {
    result = await deleteAccount(session.profile.id, session.clerkUserId);
  } catch (error) {
    console.error("[account-delete] Unexpected error —", error);
    return NextResponse.json({ error: "Account deletion failed due to an unexpected error." }, { status: 500 });
  }

  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: 409 });
  }

  return NextResponse.json({
    success: true,
    details: result.details,
  }, { status: 200 });
}