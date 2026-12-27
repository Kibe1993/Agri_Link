import { type NextRequest, NextResponse } from "next/server";
import { getSupabasePublic } from "@/lib/supabase/public";
import type { GeographicalEntity } from "@/types/geo.types";

/** M4: GET /api/geo-entities — returns geographical entities (counties, localities, wards)
 * Query params: entity_type (county|locality|ward|country), parent_id (filter by parent) */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const entityType = searchParams.get("entity_type");
  const parentId = searchParams.get("parent_id");

  try {
    const supabase = await getSupabasePublic();
    let query = supabase
      .from("geographical_entity")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });

    if (entityType) {
      query = query.eq("entity_type", entityType as "county" | "locality" | "ward" | "country" | "region" | "constituency" | "sub_county");
    }
    if (parentId) {
      query = query.eq("parent_id", parentId);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ entities: (data as GeographicalEntity[] | null) ?? [] });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch geo entities";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export const dynamic = "force-dynamic";