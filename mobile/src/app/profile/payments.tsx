import { StyleSheet, View, Text, FlatList } from "react-native";
import { useUser } from "@clerk/expo";
import { colors, spacing, typography, radius } from "@/styles/tokens";
import { usePaymentHistory } from "@/lib/query/hooks/use-profile";
import { LoadingState, ErrorState, EmptyState } from "@/components/primitives/states";
import type { Payment, PaymentStatus } from "@/types/payment.types";

const STATUS_LABELS: Record<PaymentStatus, string> = {
  initiated: "Initiated",
  pending: "Pending",
  successful: "Successful",
  failed: "Failed",
  cancelled: "Cancelled",
  reversed: "Reversed",
};

const STATUS_COLORS: Record<PaymentStatus, string> = {
  initiated: colors.textSecondary,
  pending: colors.copper,
  successful: colors.success,
  failed: colors.error,
  cancelled: colors.textSecondary,
  reversed: colors.textSecondary,
};

export default function PaymentHistoryScreen() {
  const { user } = useUser();
  const username = user?.username ?? null;
  const { data: payments, isLoading, isError, error, refetch } = usePaymentHistory(username);

  if (isLoading) {
    return <View style={styles.container}><LoadingState label="Loading payments..." /></View>;
  }
  if (isError) {
    return (
      <View style={styles.container}>
        <ErrorState title="Failed to load" message={error?.message} onRetry={() => refetch()} />
      </View>
    );
  }

  const items = payments ?? [];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Payment History</Text>
      </View>
      {items.length === 0 ? (
        <EmptyState title="No payments yet" message="Your payment history will appear here" />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <Text style={styles.amount}>KES {item.amount.toLocaleString()}</Text>
                <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[item.status] + "20" }]}>
                  <Text style={[styles.statusText, { color: STATUS_COLORS[item.status] }]}>
                    {STATUS_LABELS[item.status]}
                  </Text>
                </View>
              </View>
              <Text style={styles.purpose}>{item.payment_purpose.replace(/_/g, " ")}</Text>
              <Text style={styles.date}>{new Date(item.created_at).toLocaleDateString("en-KE")}</Text>
              {item.provider_receipt_number ? (
                <Text style={styles.receipt}>Receipt: {item.provider_receipt_number}</Text>
              ) : null}
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.ivory },
  header: {
    padding: spacing[4],
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { fontSize: typography.cardHeading, fontWeight: "700", color: colors.primary },
  list: { padding: spacing[4], gap: spacing[3] },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing[3],
    gap: 2,
  },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  amount: { fontSize: typography.body, fontWeight: "700", color: colors.text },
  statusBadge: { paddingHorizontal: spacing[2], paddingVertical: 2, borderRadius: radius.pill },
  statusText: { fontSize: typography.metadata, fontWeight: "600" },
  purpose: { fontSize: typography.bodySm, color: colors.textSecondary, textTransform: "capitalize" },
  date: { fontSize: typography.metadata, color: colors.textSecondary },
  receipt: { fontSize: typography.metadata, color: colors.textSecondary, marginTop: 2 },
});