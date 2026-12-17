import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { listBrackets, createPricingBracket } from "@/services/pricing-bracket.service";
import { createBracketSchema } from "@/schemas/unified-profile.schema";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

export async function GET() {
  try {
    const brackets = await listBrackets();
    return NextResponse.json({ brackets });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to list brackets");
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createBracketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.issues }, { status: 422 });
  }

  try {
    const bracket = await createPricingBracket(session, parsed.data);
    return NextResponse.json({ bracket }, { status: 201 });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to create bracket");
    return NextResponse.json({ error: message }, { status });
  }
}