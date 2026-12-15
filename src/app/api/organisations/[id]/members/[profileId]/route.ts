import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { updateMemberRole } from "@/services/organisation-member.service";
import { updateMemberRoleSchema } from "@/schemas/organisation-member.schema";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; profileId: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id, profileId } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = updateMemberRoleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    const member = await updateMemberRole(session, id, profileId, parsed.data.role);
    return NextResponse.json({ member }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update member role";
    const status = error instanceof Error && "statusCode" in error
      ? (error as { statusCode: number }).statusCode
      : 500;
    return NextResponse.json({ error: message }, { status });
  }
}