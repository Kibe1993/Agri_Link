import { StyleSheet, View, Text } from "react-native";
import { colors, spacing, typography, radius } from "@/styles/tokens";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react-native";
import type { Payment } from "@/types/payment.types";

type Props = {
  payment: Payment | null;
  isPolling: boolean;
};

export function PaymentStatusPoller({ payment, isPolling }: Props) {
  if (!payment && isPolling) {
    return (
      <View style={[styles.container, styles.pending]}>
        <Loader2 size={20} color={colors.primary} />
        <Text style={styles.message}>Waiting for payment confirmation...</Text>
      </View>
    );
  }

  if (!payment) return null;

  if (payment.status === "successful" && payment.fulfilment_status === "fulfilled") {
    return (
      <View style={[styles.container, styles.success]}>
        <CheckCircle2 size={20} color={colors.success} />
        <Text style={[styles.message, styles.successText]}>Payment confirmed. Credits granted.</Text>
      </View>
    );
  }

  if (payment.status === "successful" && payment.fulfilment_status === "pending") {
    return (
      <View style={[styles.container, styles.pending]}>
        <Loader2 size={20} color={colors.primary} />
        <Text style={styles.message}>Payment received. Granting credits...</Text>
      </View>
    );
  }

  if (payment.status === "failed" || payment.status === "cancelled" || payment.status === "reversed") {
    return (
      <View style={[styles.container, styles.error]}>
        <XCircle size={20} color={colors.error} />
        <Text style={[styles.message, styles.errorText]}>
          {payment.failure_reason ?? `Payment ${payment.status}`}
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, styles.pending]}>
      <Loader2 size={20} color={colors.primary} />
      <Text style={styles.message}>Processing payment...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    padding: spacing[3],
    borderRadius: radius.md,
  },
  pending: { backgroundColor: colors.infoBg },
  success: { backgroundColor: colors.successBg },
  error: { backgroundColor: colors.errorBg },
  message: { fontSize: typography.bodySm, fontWeight: "600", color: colors.infoText, flex: 1 },
  successText: { color: colors.successText },
  errorText: { color: colors.errorText },
});