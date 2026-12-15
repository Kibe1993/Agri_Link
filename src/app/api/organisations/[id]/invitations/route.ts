import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/services/auth.service";
import { createInvitation, listInvitations } from "@/services/organisation-invitation.service";
import { organisationRoleSchema } from "@/schemas/organisation-member.schema";

const createInvitationBodySchema = z
  .object({
    invitee_email: z.string().email().optional().nullable(),
    invitee_profile_id: z.string().uuid().optional().nullable(),
    role: organisationRoleSchema,
    expires_at: z.string().datetime(),
  })
  .refine(
    (data) => data.invitee_email != null || data.invitee_profile_id != null,
    { message: "Either invitee_email or invitee_profile_id must be provided" },
  )
  .refine(
    (data) => new Date(data.expires_at).getTime() > Date.now(),
    { message: "expires_at must be in the future" },
  );

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const invitations = await listInvitations(session, id);
    return NextResponse.json({ invitations }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to list invitations";
    const status = error instanceof Error && "statusCode" in error
      ? (error as { statusCode: number }).statusCode
      : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createInvitationBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    const result = await createInvitation(session, {
      organisation_id: id,
      invitee_email: parsed.data.invitee_email ?? undefined,
      invitee_profile_id: parsed.data.invitee_profile_id ?? undefined,
      role: parsed.data.role,
      expires_at: parsed.data.expires_at,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create invitation";
    const status = error instanceof Error && "statusCode" in error
      ? (error as { statusCode: number }).statusCode
      : 500;
    return NextResponse.json({ error: message }, { status });
  }
}