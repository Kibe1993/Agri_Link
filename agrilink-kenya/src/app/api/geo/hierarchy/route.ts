import { type NextRequest, NextResponse } from "next/server";
import { getGeoHierarchy } from "@/services/geo.service";
import { geoHierarchyQuerySchema } from "@/schemas/geo.schema";
import { success, failure } from "@/lib/errors";

export async function GET(request: NextRequest) {
  const params = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = geoHierarchyQuerySchema.safeParse(params);
  if (!parsed.success) {
    return NextResponse.json(failure("validation.failed", "Invalid query parameters"), { status: 422 });
  }

  const hierarchy = await getGeoHierarchy(parsed.data.parent_id, parsed.data.entity_type);
  return NextResponse.json(success(hierarchy), { status: 200 });
}