import { StyleSheet, View, Text, Pressable, FlatList, RefreshControl, Alert, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useState, useCallback } from "react";
import { useRouter } from "expo-router";
import { useUser } from "@clerk/expo";
import { spacing, typography, radius, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { ArrowLeft, CreditCard, Calendar, Briefcase, Sparkles } from "lucide-react-native";
import { useMyProfile } from "@/lib/query/hooks/use-profile";
import { useInitiatePayment } from "@/lib/query/hooks/use-payment";
import { apiGet } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import { LoadingState, EmptyState, ErrorState } from "@/components/primitives/states";

type Subscription = {
  id: string;
  plan_name: string;
  status: string;
  started_at: string;
  ends_at: string | null;
  amount_paid: number | null;
};

const BUSINESS_PACKAGES = [
  { key: "starter" as const, name: "Starter", description: "Basic business tools for small-scale sellers" },
  { key: "growth" as const, name: "Growth", description: "Advanced analytics and increased listing limits" },
  { key: "premium" as const, name: "Premium", description: "Full suite: priority support, verified badge, unlimited listings" },
];

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-KE", { month: "short", day: "numeric", year: "numeric" });
}

export default function SubscriptionsScreen() {
  const colors = useColors();
  const styles = createStyles(colors);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useUser();
  const userId = user?.id ?? null;
  const { data: profile } = useMyProfile(userId);
  const businessPackageMutation = useInitiatePayment();

  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadSubscriptions = useCallback(async (isRefresh = false) => {
    if (!profile?.username) return;
    if (isRefresh) setIsRefreshing(true);
    else setIsLoading(true);
    setIsError(false);
    const result = await apiGet<{ subscriptions: Subscription[] }>(
      endpoints.profileSubscriptions(profile.username),
    );
    if (result.ok && result.data) {
      setSubscriptions(result.data.subscriptions ?? []);
    } else {
      setIsError(true);
    }
    setIsLoading(false);
    setIsRefreshing(false);
  }, [profile?.username]);

  useState(() => { if (profile?.username) void loadSubscriptions(); });

  const handleSubscribe = useCallback((pkg: typeof BUSINESS_PACKAGES[number]) => {
    Alert.alert(
      `Subscribe to ${pkg.name}`,
      pkg.description,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Continue to pay",
          onPress: () => {
            businessPackageMutation.mutate(
              { business_package: pkg.key },
              {
                onSuccess: (result) => {
                  Alert.alert(
                    "Payment initiated",
                    result.customerMessage ?? "Check your phone for the M-Pesa prompt.",
                    [{ text: "OK" }],
                  );
                },
                onError: (err: Error) => Alert.alert("Failed", err.message),
              },
            );
          },
        },
      ],
    );
  }, [businessPackageMutation]);

  const renderItem = useCallback(({ item }: { item: Subscription }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <CreditCard size={16} color={colors.primary} />
        <Text style={styles.planName}>{item.plan_name}</Text>
        <View style={[styles.statusBadge, item.status === "active" && styles.statusActive]}>
          <Text style={styles.statusText}>{item.status}</Text>
        </View>
      </View>
      <View style={styles.dateRow}>
        <Calendar size={12} color={colors.textSecondary} />
        <Text style={styles.dateText}>Started: {formatDate(item.started_at)}</Text>
      </View>
      {item.ends_at ? (
        <Text style={styles.dateText}>Expires: {formatDate(item.ends_at)}</Text>
      ) : null}
      {item.amount_paid !== null ? (
        <Text style={styles.amount}>KES {item.amount_paid.toLocaleString()}</Text>
      ) : null}
    </View>
  ), [colors, styles]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <ArrowLeft size={24} color={colors.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>Subscriptions</Text>
      </View>
      <ScrollView style={styles.scroll} contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + spacing[4] }]}>
        <Text style={styles.sectionTitle}>Active Subscriptions</Text>
        {isLoading ? (
          <LoadingState label="Loading subscriptions..." />
        ) : isError ? (
          <ErrorState title="Failed to load" onRetry={() => loadSubscriptions()} />
        ) : subscriptions.length === 0 ? (
          <EmptyState title="No subscriptions" message="You don't have any active subscriptions." />
        ) : (
          <FlatList
            data={subscriptions}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            scrollEnabled={false}
          />
        )}

        <View style={styles.packageSection}>
          <Text style={styles.sectionTitle}>Business Packages</Text>
          <Text style={styles.sectionSubtitle}>
            Subscribe to unlock advanced seller tools and features.
          </Text>
          {BUSINESS_PACKAGES.map((pkg) => (
            <Pressable
              key={pkg.key}
              style={styles.packageCard}
              onPress={() => handleSubscribe(pkg)}
              disabled={businessPackageMutation.isPending}
            >
              <View style={styles.packageHeader}>
                <Briefcase size={18} color={colors.primary} />
                <Text style={styles.packageName}>{pkg.name}</Text>
                <Sparkles size={14} color={colors.copper} />
              </View>
              <Text style={styles.packageDescription}>{pkg.description}</Text>
              <Text style={styles.packageCta}>
                {businessPackageMutation.isPending ? "Processing..." : "Subscribe & pay"}
              </Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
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
  scroll: { flex: 1 },
  scrollContent: { padding: spacing[3], gap: spacing[3] },
  sectionTitle: {
    fontSize: typography.bodySm,
    fontWeight: "600",
    color: c.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  sectionSubtitle: {
    fontSize: typography.bodySm,
    color: c.textSecondary,
    marginBottom: spacing[2],
  },
  listContent: { gap: spacing[2] },
  card: {
    backgroundColor: c.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
    padding: spacing[3],
    gap: spacing[2],
  },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: spacing[2] },
  planName: { flex: 1, fontSize: typography.body, fontWeight: "700", color: c.text },
  statusBadge: {
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: c.secondaryLight,
  },
  statusActive: { backgroundColor: c.successBg },
  statusText: { fontSize: typography.metadata, fontWeight: "600", color: c.textSecondary },
  dateRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  dateText: { fontSize: typography.metadata, color: c.textSecondary },
  amount: { fontSize: typography.body, fontWeight: "700", color: c.primary },
  packageSection: { marginTop: spacing[4], gap: spacing[2] },
  packageCard: {
    backgroundColor: c.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
    padding: spacing[3],
    gap: spacing[2],
  },
  packageHeader: { flexDirection: "row", alignItems: "center", gap: spacing[2] },
  packageName: { flex: 1, fontSize: typography.body, fontWeight: "700", color: c.text },
  packageDescription: { fontSize: typography.bodySm, color: c.textSecondary },
  packageCta: {
    fontSize: typography.bodySm,
    fontWeight: "600",
    color: c.primary,
    marginTop: spacing[1],
  },
});