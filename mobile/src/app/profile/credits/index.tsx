import { StyleSheet, View, Text, Pressable, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Link } from "expo-router";
import { useUser } from "@clerk/expo";
import { spacing, typography, radius, shadows, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { Plus } from "lucide-react-native";
import { useCredits, useMyCreditBalance } from "@/lib/query/hooks/use-profile";
import { CreditSummaryCard } from "@/components/profile/credit-summary";
import { LoadingState, ErrorState } from "@/components/primitives/states";

export default function CreditsScreen() {
  const colors = useColors();
  const styles = createStyles(colors);
  const insets = useSafeAreaInsets();
  const { user } = useUser();
  const username = user?.username ?? null;
  const userId = user?.id ?? null;
  const { data: creditSummary, isLoading, isError, error } = useCredits(username);
  const { data: balanceData } = useMyCreditBalance(userId);

  if (isLoading) {
    return <View style={styles.container}><LoadingState label="Loading credits..." /></View>;
  }
  if (isError) {
    return (
      <View style={styles.container}>
        <ErrorState title="Failed to load credits" message={error?.message} />
      </View>
    );
  }

  const balance = balanceData?.balance ?? creditSummary?.totalRemaining ?? 0;

  return (
    <ScrollView style={styles.container} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing[4] }]}>
      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Available credits</Text>
        <Text style={styles.balanceValue}>{balance}</Text>
        <Link href="/profile/credits/purchase" asChild>
          <Pressable style={styles.purchaseButton}>
            <Plus size={16} color={colors.primary} />
            <Text style={styles.purchaseText}>Buy credits</Text>
          </Pressable>
        </Link>
      </View>

      {creditSummary ? <CreditSummaryCard summary={creditSummary} /> : null}

      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>How credits work</Text>
        <Text style={styles.infoText}>
          Credits are consumed when you publish a listing. Each listing publication
          uses credits based on your activity bracket. Buy credits in bundles to
          publish multiple listings.
        </Text>
      </View>
    </ScrollView>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.ivory },
  content: { padding: spacing[4], gap: spacing[4] },
  balanceCard: {
    alignItems: "center",
    gap: spacing[2],
    padding: spacing[6],
    backgroundColor: c.primary,
    borderRadius: radius.lg,
    ...shadows.md,
  },
  balanceLabel: { fontSize: typography.bodySm, color: c.surface, opacity: 0.9 },
  balanceValue: { fontSize: 48, fontWeight: "700", color: c.surface },
  purchaseButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    backgroundColor: c.surface,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderRadius: radius.md,
    marginTop: spacing[2],
  },
  purchaseText: { fontSize: typography.body, color: c.primary, fontWeight: "600" },
  infoCard: {
    padding: spacing[4],
    backgroundColor: c.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
    ...shadows.sm,
  },
  infoTitle: { fontSize: typography.body, fontWeight: "600", color: c.text, marginBottom: spacing[2] },
  infoText: { fontSize: typography.bodySm, color: c.textSecondary, lineHeight: typography.bodySm * typography.lineHeightRelaxed },
});