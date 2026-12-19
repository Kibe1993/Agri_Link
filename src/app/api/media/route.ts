import { type NextRequest, NextResponse } from "next/server";
import { getEntityMedia, getEntityMediaPublic } from "@/services/media.service";
import { entityRefSchema } from "@/schemas/media.schema";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";
import type { EntityType } from "@/types/media.types";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const searchParams = request.nextUrl.searchParams;
  const entityType = searchParams.get("entity_type");
  const entityId = searchParams.get("entity_id");

  if (!entityType || !entityId) {
    return NextResponse.json(
      { error: "entity_type and entity_id query params are required" },
      { status: 422 },
    );
  }

  const parsed = entityRefSchema.safeParse({ entity_type: entityType, entity_id: entityId });
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  const entityRef = {
    entityType: parsed.data.entity_type as EntityType,
    entityId: parsed.data.entity_id,
  };

  try {
    try {
      const media = await getEntityMedia(entityRef);
      return NextResponse.json({ media }, { status: 200 });
    } catch {
      const media = await getEntityMediaPublic(entityRef);
      return NextResponse.json({ media }, { status: 200 });
    }
  } catch (error) {
    const status = getErrorStatusCode(error);
    const message = safeErrorMessage(error, "Failed to fetch media");
    return NextResponse.json({ error: message }, { status });
  }
}