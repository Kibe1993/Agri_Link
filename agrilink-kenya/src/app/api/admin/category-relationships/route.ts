import { type NextRequest, NextResponse } from "next/server";
import { getAllRelationships, createRelationship } from "@/services/category-relationship.service";
import { createRelationshipSchema } from "@/schemas/category-relationship.schema";
import { getSession } from "@/services/auth.service";
import { hasPermission } from "@/lib/permissions";
import { success, failure } from "@/lib/errors";
import { logError } from "@/lib/logger";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json(failure("auth.unauthorized", "Authentication required"), { status: 401 });
  if (!hasPermission(session, "admin:audit:read")) {
    return NextResponse.json(failure("auth.forbidden", "Admin access required"), { status: 403 });
  }

  try {
    const relationships = await getAllRelationships();
    return NextResponse.json(success(relationships), { status: 200 });
  } catch (err) {
    logError("category_relationship.list_failed", { error: err instanceof Error ? err.message : "unknown" });
    return NextResponse.json(failure("internal.error", "Failed to load relationships"), { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json(failure("auth.unauthorized", "Authentication required"), { status: 401 });
  if (!hasPermission(session, "admin:audit:trigger")) {
    return NextResponse.json(failure("auth.forbidden", "Admin access required"), { status: 403 });
  }

  const body = await request.json();
  const parsed = createRelationshipSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(failure("validation.failed", "Invalid relationship input"), { status: 422 });
  }

  try {
    const relationship = await createRelationship(parsed.data, session.clerkUserId);
    return NextResponse.json(success(relationship), { status: 201 });
  } catch (err) {
    logError("category_relationship.create_failed", { error: err instanceof Error ? err.message : "unknown" });
    return NextResponse.json(failure("internal.error", "Failed to create relationship"), { status: 500 });
  }
}