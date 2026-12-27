import { apiPost, apiGet, getApiClient, ok, fail, normaliseError, getIdempotencyKey } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";
import type { Payment, InitiatePaymentResult } from "@/types/payment.types";
import { initiatePaymentSchema } from "@/schemas/payment.schema";
import type { InitiatePaymentInput } from "@/schemas/payment.schema";

export async function initiatePayment(input: InitiatePaymentInput): Promise<ApiResult<InitiatePaymentResult>> {
  const parsed = initiatePaymentSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      data: null,
      error: {
        code: "validation.failed",
        message: parsed.error.issues[0]?.message ?? "Invalid payment input",
        statusCode: 422,
      },
    };
  }
  const idempotencyKey = getIdempotencyKey();
  return apiPost<InitiatePaymentResult>(endpoints.paymentsInitiate, {
    ...parsed.data,
    idempotencyKey,
  });
}

/** S13: web returns {payment}, unwrap to bare Payment */
export async function getPaymentStatus(paymentId: string): Promise<ApiResult<Payment>> {
  try {
    const response = await getApiClient().get(`/payments/${paymentId}`);
    const body = response.data as { payment?: Payment };
    if (body.payment) {
      return ok(body.payment);
    }
    return fail({
      code: "not_found",
      message: "Payment not found",
      statusCode: 404,
    });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

/** S9: web returns {payments: [...]}, unwrap to bare Payment[] */
export async function getPaymentHistory(username: string): Promise<ApiResult<Payment[]>> {
  try {
    const response = await getApiClient().get(endpoints.profilePayments(username));
    const body = response.data as { payments?: Payment[] };
    return ok(body.payments ?? []);
  } catch (error) {
    return fail(normaliseError(error));
  }
}