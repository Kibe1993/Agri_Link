import { apiGet, getApiClient, ok, fail, normaliseError } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";
import type { County } from "@/types/auth.types";
import type { GeographicalEntity } from "@/types/geo.types";

/**
 * The web `/api/counties` route returns `{ counties: County[] }`
 * rather than the standard `{ data: County[] }` envelope. Extract the
 * `counties` field so the mobile client gets a clean array.
 */
export async function getCounties(): Promise<ApiResult<County[]>> {
  try {
    const response = await getApiClient().get(endpoints.counties);
    const body = response.data as { counties?: County[] };
    if (body?.counties) {
      return ok(body.counties);
    }
    return fail({
      code: "not_found",
      message: "Counties not found",
      statusCode: 404,
    });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

export async function getGeoEntities(entityType?: string): Promise<ApiResult<GeographicalEntity[]>> {
  try {
    const config = entityType ? { params: { entity_type: entityType } } : undefined;
    const response = await getApiClient().get("/geo-entities", config);
    const body = response.data as { entities?: GeographicalEntity[] };
    return ok(body.entities ?? []);
  } catch (error) {
    return fail(normaliseError(error));
  }
}

export async function getLocalities(countyId: string): Promise<ApiResult<GeographicalEntity[]>> {
  try {
    const response = await getApiClient().get("/geo-entities", { params: { parent_id: countyId, entity_type: "locality" } });
    const body = response.data as { entities?: GeographicalEntity[] };
    return ok(body.entities ?? []);
  } catch (error) {
    return fail(normaliseError(error));
  }
}