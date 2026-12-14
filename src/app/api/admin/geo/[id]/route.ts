import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { requirePermission } from "@/lib/permissions";
import { updateGeoEntity } from "@/services/geo.service";
import { geoEntityUpdateSchema } from "@/schemas/geo.schema";
import { success, failure } from "@/lib/errors";
import { logError } from "@/lib/logger";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) return NextResponse.json(failure("auth.unauthorized", "Authentication required"), { status: 401 });
  try {
    requirePermission(session, "admin:audit:trigger");
  } catch {
    return NextResponse.json(failure("auth.forbidden", "Admin access required"), { status: 403 });
  }

  const { id } = await params;
  const body = await request.json();
  const parsed = geoEntityUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(failure("validation.failed", "Invalid geo entity update"), { status: 422 });
  }

  try {
    const entity = await updateGeoEntity(session, id, parsed.data);
    return NextResponse.json(success(entity), { status: 200 });
  } catch (err) {
    logError("geo.entity.update_failed", { error: err instanceof Error ? err.message : "unknown" });
    return NextResponse.json(failure("internal.error", "Failed to update geo entity"), { status: 500 });
  }
}