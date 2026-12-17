import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { getSupabasePublic } from "@/lib/supabase/public";
import { setBracketTokenRate } from "@/services/pricing-bracket.service";
import { setBracketTokenRateSchema } from "@/schemas/unified-profile.schema";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    const supabase = await getSupabasePublic();
    const { data, error } = await supabase
      .from("bracket_token_rate")
      .select("*")
      .eq("bracket_id", id)
      .order("activity");

    if (error) throw new Error(`Failed to fetch rates: ${error.message}`);

    return NextResponse.json({ rates: data ?? [] });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to fetch rates");
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = setBracketTokenRateSchema.safeParse({ ...(body as Record<string, unknown>), bracket_id: id });
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.issues }, { status: 422 });
  }

  try {
    const rate = await setBracketTokenRate(session, parsed.data);
    return NextResponse.json({ rate }, { status: 201 });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to set token rate");
    return NextResponse.json({ error: message }, { status });
  }
}