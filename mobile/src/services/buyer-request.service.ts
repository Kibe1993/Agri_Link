import { apiGet, apiPost, ok, fail, normaliseError } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";

export type MyBuyerRequest = {
  id: string;
  title: string;
  description: string | null;
  category_id: string;
  county_id: string | null;
  locality: string | null;
  quantity: number | null;
  quantity_unit: string | null;
  minimum_budget: number | null;
  maximum_budget: number | null;
  status: string;
  expires_at: string;
  created_at: string;
  updated_at: string;
  profile_id: string;
};

export type BuyerRequestRenewalResult = {
  paymentId: string;
  checkoutRequestId: string;
  customerMessage: string;
};

/** GET /api/buyer-requests — returns the authenticated user's own buyer requests. */
export async function getMyBuyerRequests(): Promise<ApiResult<MyBuyerRequest[]>> {
  try {
    const response = await apiGet<{ requests: MyBuyerRequest[] }>(endpoints.buyerRequests);
    if (response.ok && response.data) {
      return ok(response.data.requests ?? []);
    }
    return fail(response.error ?? { code: "unknown", message: "Failed to load", statusCode: 500 });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

/** POST /api/buyer-requests/[id]/renew — initiate renewal payment (or free renewal). */
export async function renewBuyerRequest(id: string): Promise<ApiResult<BuyerRequestRenewalResult>> {
  return apiPost<BuyerRequestRenewalResult>(endpoints.buyerRequestRenew(id), {});
}