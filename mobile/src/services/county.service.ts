import { apiGet } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";
import type { County } from "@/types/auth.types";
import type { GeographicalEntity } from "@/types/geo.types";

export async function getCounties(): Promise<ApiResult<County[]>> {
  return apiGet<County[]>(endpoints.counties);
}

export async function getGeoEntities(entityType?: string): Promise<ApiResult<GeographicalEntity[]>> {
  const params = entityType ? { entity_type: entityType } : undefined;
  return apiGet<GeographicalEntity[]>("/geo-entities", params);
}

export async function getLocalities(countyId: string): Promise<ApiResult<GeographicalEntity[]>> {
  return apiGet<GeographicalEntity[]>("/geo-entities", { parent_id: countyId, entity_type: "locality" });
}