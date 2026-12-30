import { StyleSheet, View, Text, Pressable, FlatList, RefreshControl } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useState, useCallback } from "react";
import { useRouter } from "expo-router";
import { spacing, typography, radius, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { ArrowLeft, Building2, ExternalLink } from "lucide-react-native";
import { apiGet } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import { LoadingState, EmptyState, ErrorState } from "@/components/primitives/states";

type InstitutionalOffering = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  offering_type: string;
  application_method: string;
  external_application_url: string | null;
  loan_amount_min: number | null;
  loan_amount_max: number | null;
  interest_rate_min: number | null;
  interest_rate_max: number | null;
};

export default function FinanceScreen() {
  const colors = useColors();
  const styles = createStyles(colors);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [offerings, setOfferings] = useState<InstitutionalOffering[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadOfferings = useCallback(async (isRefresh = false) => {
    if (isRefresh) setIsRefreshing(true);
    else setIsLoading(true);
    setIsError(false);
    const result = await apiGet<{ offerings: InstitutionalOffering[] }>(endpoints.institutionalOfferings);
    if (result.ok && result.data) {
      setOfferings(result.data.offerings ?? []);
    } else {
      setIsError(true);
    }
    setIsLoading(false);
    setIsRefreshing(false);
  }, []);

  useState(() => { void loadOfferings(); });

  const renderItem = useCallback(({ item }: { item: InstitutionalOffering }) => (
    <Pressable
      style={styles.card}
      onPress={() => router.push(`/institutions/${item.id}` as never)}
    >
      <View style={styles.cardHeader}>
        <Building2 size={16} color={colors.primary} />
        <Text style={styles.offeringType}>{item.offering_type.replace(/_/g, " ")}</Text>
      </View>
      <Text style={styles.cardTitle}>{item.title}</Text>
      {item.description ? (
        <Text style={styles.cardDescription} numberOfLines={3}>{item.description}</Text>
      ) : null}
      <View style={styles.metaRow}>
        {item.loan_amount_min !== null && item.loan_amount_max !== null ? (
          <Text style={styles.metaText}>
            KES {item.loan_amount_min.toLocaleString()} – {item.loan_amount_max.toLocaleString()}
          </Text>
        ) : null}
        {item.interest_rate_min !== null ? (
          <Text style={styles.metaText}>
            {item.interest_rate_min}%
            {item.interest_rate_max !== null ? ` – ${item.interest_rate_max}%` : ""} interest
          </Text>
        ) : null}
      </View>
      {item.external_application_url ? (
        <View style={styles.applyRow}>
          <ExternalLink size={12} color={colors.primary} />
          <Text style={styles.applyText}>Apply externally</Text>
        </View>
      ) : null}
    </Pressable>
  ), [router, styles, colors]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <ArrowLeft size={24} color={colors.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>Financial Products</Text>
      </View>
      {isLoading ? (
        <LoadingState label="Loading financial products..." />
      ) : isError ? (
        <ErrorState title="Failed to load" onRetry={() => loadOfferings()} />
      ) : offerings.length === 0 ? (
        <EmptyState title="No financial products" message="Offerings from verified institutions will appear here." />
      ) : (
        <FlatList
          data={offerings}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + spacing[4] }]}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => loadOfferings(true)}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
        />
      )}
    </View>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.ivory },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    padding: spacing[4],
    backgroundColor: c.surface,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  headerTitle: { fontSize: typography.cardHeading, fontWeight: "700", color: c.text },
  listContent: { padding: spacing[3], gap: spacing[2] },
  card: {
    backgroundColor: c.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
    padding: spacing[3],
    gap: spacing[2],
  },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: spacing[2] },
  offeringType: {
    fontSize: typography.metadata,
    fontWeight: "600",
    color: c.secondary,
    textTransform: "uppercase",
  },
  cardTitle: { fontSize: typography.body, fontWeight: "700", color: c.text },
  cardDescription: { fontSize: typography.bodySm, color: c.textSecondary },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing[2] },
  metaText: { fontSize: typography.metadata, color: c.citron, fontWeight: "600" },
  applyRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  applyText: { fontSize: typography.metadata, color: c.citron },
});