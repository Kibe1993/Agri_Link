import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { hasPermission, requirePermission } from "@/lib/permissions";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { createGeoEntity } from "@/services/geo.service";
import { geoEntityCreateSchema } from "@/schemas/geo.schema";
import { success, failure } from "@/lib/errors";
import { logError } from "@/lib/logger";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json(failure("auth.unauthorized", "Authentication required"), { status: 401 });
  if (!hasPermission(session, "admin:audit:read")) {
    return NextResponse.json(failure("auth.forbidden", "Admin access required"), { status: 403 });
  }

  const entityType = request.nextUrl.searchParams.get("entity_type") ?? undefined;
  const supabase = await getSupabaseServiceRole();
  let query = supabase.from("geographical_entity").select("*").order("sort_order", { ascending: true });
  if (entityType) {
    query = query.eq("entity_type", entityType as "country" | "region" | "county" | "constituency" | "sub_county" | "ward" | "locality");
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json(failure("internal.error", error.message), { status: 500 });
  }

  return NextResponse.json(success(data ?? []), { status: 200 });
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json(failure("auth.unauthorized", "Authentication required"), { status: 401 });
  try {
    requirePermission(session, "admin:audit:trigger");
  } catch {
    return NextResponse.json(failure("auth.forbidden", "Admin access required"), { status: 403 });
  }

  const body = await request.json();
  const parsed = geoEntityCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(failure("validation.failed", "Invalid geo entity input"), { status: 422 });
  }

  try {
    const entity = await createGeoEntity(session, parsed.data);
    return NextResponse.json(success(entity), { status: 201 });
  } catch (err) {
    logError("geo.entity.create_failed", { error: err instanceof Error ? err.message : "unknown" });
    return NextResponse.json(failure("internal.error", "Failed to create geo entity"), { status: 500 });
  }
}