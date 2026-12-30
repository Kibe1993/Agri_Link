import { StyleSheet, View, Text, Pressable, RefreshControl, Alert, SectionList } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useState, useCallback, useMemo } from "react";
import { useRouter } from "expo-router";
import { useAuth } from "@clerk/expo";
import { spacing, typography, radius, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { Clock, Package, MapPin, ArrowLeft, RefreshCw } from "lucide-react-native";
import { apiGet } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import { LoadingState, EmptyState, ErrorState } from "@/components/primitives/states";
import { useMyBuyerRequests, useRenewBuyerRequest, type MyBuyerRequest } from "@/lib/query/hooks/use-buyer-request";

type PublicBuyerRequest = {
  id: string;
  title: string;
  description: string | null;
  category_name: string;
  county_name: string | null;
  locality: string | null;
  quantity: number | null;
  quantity_unit: string | null;
  minimum_budget: number | null;
  maximum_budget: number | null;
  buyer_name: string | null;
  expires_at: string;
};

function formatBudget(min: number | null, max: number | null): string | null {
  if (min === null && max === null) return null;
  if (min !== null && max !== null) return `KES ${min.toLocaleString()} – ${max.toLocaleString()}`;
  if (min !== null) return `From KES ${min.toLocaleString()}`;
  return `Up to KES ${(max as number).toLocaleString()}`;
}

function formatExpiry(expiresAt: string): string {
  const diff = new Date(expiresAt).getTime() - Date.now();
  const days = Math.max(0, Math.round(diff / (24 * 60 * 60 * 1000)));
  if (days <= 0) return "Expiring soon";
  if (days === 1) return "1 day left";
  return `${days} days left`;
}

export default function BuyerRequestsScreen() {
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isSignedIn } = useAuth();

  const [publicRequests, setPublicRequests] = useState<PublicBuyerRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const myRequestsQuery = useMyBuyerRequests(!!isSignedIn);
  const renewMutation = useRenewBuyerRequest();

  const loadRequests = useCallback(async (isRefresh = false) => {
    if (isRefresh) setIsRefreshing(true);
    else setIsLoading(true);
    setIsError(false);
    const result = await apiGet<PublicBuyerRequest[]>(endpoints.buyerRequestsPublic);
    if (result.ok && result.data) {
      setPublicRequests(result.data);
    } else {
      setIsError(true);
      setErrorMessage(result.error?.message);
    }
    setIsLoading(false);
    setIsRefreshing(false);
  }, []);

  useState(() => { void loadRequests(); });

  const handleRenew = useCallback((request: MyBuyerRequest) => {
    Alert.alert(
      "Renew buyer request",
      `Renew "${request.title}"? This will extend its expiry by 30 days.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Renew",
          onPress: () => {
            renewMutation.mutate(request.id, {
              onSuccess: (result) => {
                if (result.paymentId) {
                  Alert.alert(
                    "Payment initiated",
                    result.customerMessage ?? "Check your phone for the M-Pesa prompt.",
                  );
                } else {
                  Alert.alert("Renewed", result.customerMessage ?? "Your request has been renewed.");
                }
              },
              onError: (err: Error) => Alert.alert("Failed", err.message),
            });
          },
        },
      ],
    );
  }, [renewMutation]);

  const sections = useMemo(() => {
    const result: Array<{
      title: string;
      data: Array<{ type: "mine"; request: MyBuyerRequest } | { type: "public"; request: PublicBuyerRequest }>;
    }> = [];

    if (isSignedIn && myRequestsQuery.data && myRequestsQuery.data.length > 0) {
      result.push({
        title: "My Requests",
        data: myRequestsQuery.data.map((r) => ({ type: "mine" as const, request: r })),
      });
    }

    result.push({
      title: "All Buyer Requests",
      data: publicRequests.map((r) => ({ type: "public" as const, request: r })),
    });

    return result;
  }, [isSignedIn, myRequestsQuery.data, publicRequests]);

  const renderSectionHeader = useCallback(({ section: { title } }: { section: { title: string } }) => (
    <Text style={styles.sectionHeader}>{title}</Text>
  ), [styles]);

  const renderItem = useCallback(
    ({ item }: { item: { type: "mine"; request: MyBuyerRequest } | { type: "public"; request: PublicBuyerRequest } }) => {
      if (item.type === "mine") {
        const r = item.request;
        const canRenew = r.status === "expired" || r.status === "active";
        return (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={[styles.category, styles.statusBadgeInline]}>{r.status}</Text>
              <View style={styles.expiryRow}>
                <Clock size={12} color={colors.textSecondary} />
                <Text style={styles.expiry}>{formatExpiry(r.expires_at)}</Text>
              </View>
            </View>
            <Text style={styles.cardTitle}>{r.title}</Text>
            {r.description ? (
              <Text style={styles.cardDescription} numberOfLines={3}>{r.description}</Text>
            ) : null}
            {formatBudget(r.minimum_budget, r.maximum_budget) ? (
              <Text style={styles.budget}>{formatBudget(r.minimum_budget, r.maximum_budget)}</Text>
            ) : null}
            {canRenew ? (
              <Pressable
                style={styles.renewBtn}
                onPress={() => handleRenew(r)}
                disabled={renewMutation.isPending}
              >
                <RefreshCw size={14} color={colors.primary} />
                <Text style={styles.renewText}>
                  {renewMutation.isPending ? "Processing..." : "Renew"}
                </Text>
              </Pressable>
            ) : null}
          </View>
        );
      }

      const r = item.request;
      return (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.category}>{r.category_name}</Text>
            <View style={styles.expiryRow}>
              <Clock size={12} color={colors.textSecondary} />
              <Text style={styles.expiry}>{formatExpiry(r.expires_at)}</Text>
            </View>
          </View>
          <Text style={styles.cardTitle}>{r.title}</Text>
          {r.description ? (
            <Text style={styles.cardDescription} numberOfLines={3}>{r.description}</Text>
          ) : null}
          <View style={styles.metaRow}>
            {r.quantity !== null ? (
              <View style={styles.metaItem}>
                <Package size={12} color={colors.textSecondary} />
                <Text style={styles.metaText}>
                  {r.quantity.toLocaleString()}{r.quantity_unit ? ` ${r.quantity_unit}` : ""}
                </Text>
              </View>
            ) : null}
            {r.county_name ? (
              <View style={styles.metaItem}>
                <MapPin size={12} color={colors.textSecondary} />
                <Text style={styles.metaText}>
                  {r.county_name}{r.locality ? `, ${r.locality}` : ""}
                </Text>
              </View>
            ) : null}
            {formatBudget(r.minimum_budget, r.maximum_budget) ? (
              <Text style={styles.budget}>{formatBudget(r.minimum_budget, r.maximum_budget)}</Text>
            ) : null}
          </View>
          {r.buyer_name ? (
            <Text style={styles.buyer}>Posted by {r.buyer_name}</Text>
          ) : null}
        </View>
      );
    },
    [handleRenew, renewMutation.isPending, styles, colors],
  );

  const onRefresh = useCallback(() => {
    loadRequests(true);
    if (isSignedIn) myRequestsQuery.refetch();
  }, [loadRequests, isSignedIn, myRequestsQuery]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <ArrowLeft size={24} color={colors.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>Buyer Requests</Text>
      </View>
      {isLoading ? (
        <LoadingState label="Loading buyer requests..." />
      ) : isError ? (
        <ErrorState title="Failed to load" message={errorMessage} onRetry={() => loadRequests()} />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.request.id}
          renderSectionHeader={renderSectionHeader}
          renderItem={renderItem}
          contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + spacing[4] }]}
          stickySectionHeadersEnabled={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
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
  sectionHeader: {
    fontSize: typography.bodySm,
    fontWeight: "700",
    color: c.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: spacing[3],
    marginBottom: spacing[2],
  },
  listContent: { padding: spacing[3] },
  card: {
    backgroundColor: c.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
    padding: spacing[3],
    gap: spacing[2],
    marginBottom: spacing[2],
  },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  category: {
    fontSize: typography.metadata,
    fontWeight: "600",
    color: c.secondary,
    textTransform: "uppercase",
  },
  statusBadgeInline: {
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: c.secondaryLight,
    color: c.textSecondary,
  },
  expiryRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  expiry: { fontSize: typography.metadata, color: c.textSecondary },
  cardTitle: { fontSize: typography.body, fontWeight: "700", color: c.text },
  cardDescription: { fontSize: typography.bodySm, color: c.textSecondary },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing[2] },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { fontSize: typography.metadata, color: c.textSecondary },
  budget: { fontSize: typography.metadata, color: c.citron, fontWeight: "600" },
  buyer: { fontSize: typography.metadata, color: c.textSecondary },
  renewBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: c.citron,
    alignSelf: "flex-start",
  },
  renewText: {
    fontSize: typography.bodySm,
    color: c.citron,
    fontWeight: "600",
  },
});