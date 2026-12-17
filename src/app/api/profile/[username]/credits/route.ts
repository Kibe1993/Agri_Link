import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { getCredits, getCreditTransactions } from "@/services/credit.service";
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
    const [summary, transactions] = await Promise.all([
      getCredits(session),
      getCreditTransactions(session),
    ]);

    return NextResponse.json({ credits: summary, transactions });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to fetch credits");
    return NextResponse.json({ error: message }, { status });
  }
}