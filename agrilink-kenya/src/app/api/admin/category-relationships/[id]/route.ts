import { type NextRequest, NextResponse } from "next/server";
import { updateRelationship, deleteRelationship } from "@/services/category-relationship.service";
import { updateRelationshipSchema } from "@/schemas/category-relationship.schema";
import { getSession } from "@/services/auth.service";
import { hasPermission } from "@/lib/permissions";
import { success, failure } from "@/lib/errors";
import { logError } from "@/lib/logger";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json(failure("auth.unauthorized", "Authentication required"), { status: 401 });
  if (!hasPermission(session, "admin:audit:trigger")) {
    return NextResponse.json(failure("auth.forbidden", "Admin access required"), { status: 403 });
  }

  const body = await request.json();
  const parsed = updateRelationshipSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(failure("validation.failed", "Invalid update input"), { status: 422 });
  }

  try {
    const relationship = await updateRelationship(id, parsed.data, session.clerkUserId);
    return NextResponse.json(success(relationship), { status: 200 });
  } catch (err) {
    logError("category_relationship.update_failed", { error: err instanceof Error ? err.message : "unknown" });
    return NextResponse.json(failure("internal.error", "Failed to update relationship"), { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json(failure("auth.unauthorized", "Authentication required"), { status: 401 });
  if (!hasPermission(session, "admin:audit:trigger")) {
    return NextResponse.json(failure("auth.forbidden", "Admin access required"), { status: 403 });
  }

  try {
    await deleteRelationship(id, session.clerkUserId);
    return NextResponse.json(success({ deleted: true }), { status: 200 });
  } catch (err) {
    logError("category_relationship.delete_failed", { error: err instanceof Error ? err.message : "unknown" });
    return NextResponse.json(failure("internal.error", "Failed to delete relationship"), { status: 500 });
  }
}