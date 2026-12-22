import { apiPost, apiGet, getIdempotencyKey } from "@/lib/api/api-client";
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

export async function getPaymentStatus(paymentId: string): Promise<ApiResult<Payment>> {
  return apiGet<Payment>(`/payments/${paymentId}`);
}

export async function getPaymentHistory(username: string): Promise<ApiResult<Payment[]>> {
  return apiGet<Payment[]>(endpoints.profilePayments(username));
}