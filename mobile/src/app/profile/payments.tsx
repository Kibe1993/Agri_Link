import { StyleSheet, View, Text, FlatList, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useUser } from "@clerk/expo";
import { spacing, typography, radius, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { RefreshCw } from "lucide-react-native";
import { usePaymentHistory } from "@/lib/query/hooks/use-profile";
import { LoadingState, ErrorState, EmptyState } from "@/components/primitives/states";
import type { PaymentStatus, FulfilmentStatus } from "@/types/payment.types";

const STATUS_LABELS: Record<PaymentStatus, string> = {
  initiated: "Initiated",
  pending: "Pending",
  successful: "Successful",
  failed: "Failed",
  cancelled: "Cancelled",
  reversed: "Reversed",
};

const createStatusColors = (c: ColorTokens): Record<PaymentStatus, string> => ({
  initiated: c.textSecondary,
  pending: c.copper,
  successful: c.success,
  failed: c.error,
  cancelled: c.textSecondary,
  reversed: c.textSecondary,
});

const FULFILMENT_LABELS: Record<FulfilmentStatus, string> = {
  pending: "Processing",
  fulfilled: "Fulfilled",
  failed: "Fulfilment failed",
};

const createFulfilmentColors = (c: ColorTokens): Record<FulfilmentStatus, string> => ({
  pending: c.copper,
  fulfilled: c.success,
  failed: c.error,
});

function isInFlight(status: PaymentStatus): boolean {
  return status === "initiated" || status === "pending";
}

export default function PaymentHistoryScreen() {
  const colors = useColors();
  const styles = createStyles(colors);
  const statusColors = createStatusColors(colors);
  const fulfilmentColors = createFulfilmentColors(colors);
  const insets = useSafeAreaInsets();
  const { user } = useUser();
  const username = user?.username ?? null;
  const { data: payments, isLoading, isError, error, refetch, isFetching } = usePaymentHistory(username);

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
  const hasInFlight = items.some((p) => isInFlight(p.status));

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Payment History</Text>
        {hasInFlight ? (
          <Pressable style={styles.refreshButton} onPress={() => refetch()} disabled={isFetching}>
            <RefreshCw size={16} color={colors.primary} />
            <Text style={styles.refreshText}>Refresh</Text>
          </Pressable>
        ) : null}
      </View>
      {items.length === 0 ? (
        <EmptyState title="No payments yet" message="Your payment history will appear here" />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + spacing[4] }]}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <Text style={styles.amount}>KES {item.amount.toLocaleString()}</Text>
                <View style={[styles.statusBadge, { backgroundColor: statusColors[item.status] + "20" }]}>
                  <Text style={[styles.statusText, { color: statusColors[item.status] }]}>
                    {STATUS_LABELS[item.status]}
                  </Text>
                </View>
              </View>
              <Text style={styles.purpose}>{item.payment_purpose.replace(/_/g, " ")}</Text>
              <View style={styles.metaRow}>
                <Text style={styles.date}>{new Date(item.created_at).toLocaleDateString("en-KE")}</Text>
                <View style={[styles.fulfilmentBadge, { backgroundColor: fulfilmentColors[item.fulfilment_status] + "20" }]}>
                  <Text style={[styles.fulfilmentText, { color: fulfilmentColors[item.fulfilment_status] }]}>
                    {FULFILMENT_LABELS[item.fulfilment_status]}
                  </Text>
                </View>
              </View>
              {isInFlight(item.status) ? (
                <Text style={styles.processingText}>Still processing — tap Refresh to check again</Text>
              ) : null}
              {item.provider_receipt_number ? (
                <Text style={styles.receipt}>Receipt: {item.provider_receipt_number}</Text>
              ) : null}
              {item.failure_reason ? (
                <Text style={styles.failureReason}>{item.failure_reason}</Text>
              ) : null}
            </View>
          )}
        />
      )}
    </View>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.ivory },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: spacing[4],
    backgroundColor: c.surface,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  title: { fontSize: typography.cardHeading, fontWeight: "700", color: c.primary },
  refreshButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: c.primary,
  },
  refreshText: { fontSize: typography.metadata, fontWeight: "600", color: c.primary },
  list: { padding: spacing[4], gap: spacing[3] },
  card: {
    backgroundColor: c.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
    padding: spacing[3],
    gap: 2,
  },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  amount: { fontSize: typography.body, fontWeight: "700", color: c.text },
  statusBadge: { paddingHorizontal: spacing[2], paddingVertical: 2, borderRadius: radius.pill },
  statusText: { fontSize: typography.metadata, fontWeight: "600" },
  purpose: { fontSize: typography.bodySm, color: c.textSecondary, textTransform: "capitalize" },
  metaRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 2 },
  date: { fontSize: typography.metadata, color: c.textSecondary },
  fulfilmentBadge: { paddingHorizontal: spacing[2], paddingVertical: 2, borderRadius: radius.pill },
  fulfilmentText: { fontSize: typography.metadata, fontWeight: "600" },
  processingText: { fontSize: typography.metadata, color: c.copper, fontStyle: "italic", marginTop: 2 },
  receipt: { fontSize: typography.metadata, color: c.textSecondary, marginTop: 2 },
  failureReason: { fontSize: typography.metadata, color: c.error, marginTop: 2 },
});