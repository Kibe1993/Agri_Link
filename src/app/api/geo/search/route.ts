import { type NextRequest, NextResponse } from "next/server";
import { searchGeoEntities } from "@/services/geo.service";
import { geoSearchSchema } from "@/schemas/geo.schema";
import { success, failure } from "@/lib/errors";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q") ?? "";
  const limitParam = request.nextUrl.searchParams.get("limit") ?? "20";
  const parsed = geoSearchSchema.safeParse({ q, limit: Number(limitParam) });
  if (!parsed.success) {
    return NextResponse.json(failure("validation.failed", "Invalid search parameters"), { status: 422 });
  }

  const results = await searchGeoEntities(parsed.data.q, parsed.data.limit);
  return NextResponse.json(success(results), { status: 200 });
}