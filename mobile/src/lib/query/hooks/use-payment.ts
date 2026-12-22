import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/query-keys";
import { initiatePayment, getPaymentStatus } from "@/services/payment.service";
import type { InitiatePaymentInput } from "@/schemas/payment.schema";
import type { PaymentStatus } from "@/types/payment.types";

const TERMINAL_STATUSES: PaymentStatus[] = ["successful", "failed", "cancelled", "reversed"];

export function useInitiatePayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: InitiatePaymentInput) => {
      const result = await initiatePayment(input);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to initiate payment");
      }
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payments"] });
    },
  });
}

export function usePaymentStatus(paymentId: string | null) {
  return useQuery({
    queryKey: ["payment-status", paymentId],
    queryFn: async () => {
      if (!paymentId) throw new Error("Payment ID required");
      const result = await getPaymentStatus(paymentId);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to get payment status");
      }
      return result.data;
    },
    enabled: !!paymentId,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status && TERMINAL_STATUSES.includes(status)) {
        return false;
      }
      return 3000;
    },
    refetchIntervalInBackground: true,
  });
}