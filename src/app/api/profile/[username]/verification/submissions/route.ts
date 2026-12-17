import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/services/auth.service";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

const submissionSchema = z.object({
  verification_type: z.enum(["business", "professional", "institution"]),
  document_urls: z.array(z.string().url()).min(1, "At least one document required").max(10),
  notes: z.string().max(2000).optional().nullable(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> },
) {
  const { username } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.profile?.username !== username) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = submissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.issues }, { status: 422 });
  }

  try {
    const supabase = await getSupabaseAuthenticated();
    const { data, error } = await supabase
      .from("verification_submission")
      .insert({
        submitted_by_profile_id: session.profile!.id,
        verification_type: parsed.data.verification_type,
        evidence_documents: parsed.data.document_urls,
        corrections_note: parsed.data.notes ?? null,
        status: "submitted",
      })
      .select("*")
      .single();

    if (error) throw new Error(`Failed to create submission: ${error.message}`);

    return NextResponse.json({ submission: data }, { status: 201 });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to create verification submission");
    return NextResponse.json({ error: message }, { status });
  }
}