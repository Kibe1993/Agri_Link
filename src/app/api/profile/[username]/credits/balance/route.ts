import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { getCreditBalance } from "@/services/credit.service";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ username: string }> },
) {
  const { username } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.profile?.username !== username) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const totalRemaining = await getCreditBalance(session);
    return NextResponse.json({ totalRemaining });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to fetch credit balance");
    return NextResponse.json({ error: message }, { status });
  }
}