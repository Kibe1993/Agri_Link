import { StyleSheet, View, Text } from "react-native";
import { colors, spacing, typography, radius } from "@/styles/tokens";
import { CreditCard, TrendingUp, TrendingDown } from "lucide-react-native";
import type { CreditSummary, ListingCredit } from "@/types/credit.types";

type Props = {
  summary: CreditSummary;
};

export function CreditSummaryCard({ summary }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.balanceRow}>
        <CreditCard size={20} color={colors.primary} />
        <Text style={styles.balanceLabel}>Available credits</Text>
        <Text style={styles.balanceValue}>{summary.totalRemaining}</Text>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <TrendingUp size={14} color={colors.success} />
          <Text style={styles.statLabel}>Purchased</Text>
          <Text style={styles.statValue}>{summary.totalPurchased}</Text>
        </View>
        <View style={styles.statItem}>
          <TrendingDown size={14} color={colors.copper} />
          <Text style={styles.statLabel}>Consumed</Text>
          <Text style={styles.statValue}>{summary.totalConsumed}</Text>
        </View>
      </View>

      {summary.credits.length > 0 ? (
        <View style={styles.historySection}>
          <Text style={styles.historyTitle}>Credit History</Text>
          {summary.credits.map((credit) => (
            <CreditHistoryItem key={credit.id} credit={credit} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function CreditHistoryItem({ credit }: { credit: ListingCredit }) {
  const date = new Date(credit.created_at).toLocaleDateString("en-KE", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  return (
    <View style={styles.historyItem}>
      <View style={styles.historyItemLeft}>
        <Text style={styles.historyAmount}>{credit.credits_purchased} credits</Text>
        <Text style={styles.historyDate}>{date}</Text>
      </View>
      <View style={styles.historyItemRight}>
        <Text style={styles.historyRemaining}>{credit.credits_remaining} remaining</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing[4],
    gap: spacing[3],
  },
  balanceRow: { flexDirection: "row", alignItems: "center", gap: spacing[2] },
  balanceLabel: { fontSize: typography.bodySm, color: colors.textSecondary, flex: 1 },
  balanceValue: { fontSize: 32, fontWeight: "700", color: colors.primary },
  statsRow: { flexDirection: "row", gap: spacing[4] },
  statItem: { flexDirection: "row", alignItems: "center", gap: spacing[1] },
  statLabel: { fontSize: typography.metadata, color: colors.textSecondary },
  statValue: { fontSize: typography.bodySm, fontWeight: "700", color: colors.text },
  historySection: { gap: spacing[2], marginTop: spacing[2] },
  historyTitle: {
    fontSize: typography.bodySm,
    fontWeight: "600",
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  historyItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: spacing[2],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  historyItemLeft: { gap: 2 },
  historyAmount: { fontSize: typography.bodySm, fontWeight: "600", color: colors.text },
  historyDate: { fontSize: typography.metadata, color: colors.textSecondary },
  historyItemRight: {},
  historyRemaining: { fontSize: typography.metadata, color: colors.textSecondary },
});