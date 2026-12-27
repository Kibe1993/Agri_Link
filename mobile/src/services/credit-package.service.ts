import { getApiClient, ok, fail, normaliseError } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";
import type { CreditPackage } from "@/types/payment.types";

/**
 * Fetches the credit packages the current user is eligible to purchase.
 * Eligibility is resolved server-side (bracket-aware); the client only renders
 * what the backend permits.
 */
export async function getEligibleCreditPackages(): Promise<ApiResult<CreditPackage[]>> {
  try {
    const response = await getApiClient().get(endpoints.creditPackages);
    const body = response.data as { packages?: CreditPackage[] };
    return ok(body.packages ?? []);
  } catch (error) {
    return fail(normaliseError(error));
  }
}