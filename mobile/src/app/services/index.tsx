import { StyleSheet, View, Text, Pressable, FlatList, RefreshControl } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useState, useCallback } from "react";
import { useRouter } from "expo-router";
import { spacing, typography, radius, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { ArrowLeft, Briefcase } from "lucide-react-native";
import { apiGet } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import { LoadingState, EmptyState, ErrorState } from "@/components/primitives/states";

type ServiceOffering = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  pricing_model: string;
  price: number | null;
  category: { id: string; name: string; slug: string } | null;
  provider: { id: string; full_name: string | null; profile_image_url: string | null } | null;
};

export default function ServicesScreen() {
  const colors = useColors();
  const styles = createStyles(colors);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [services, setServices] = useState<ServiceOffering[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadServices = useCallback(async (isRefresh = false) => {
    if (isRefresh) setIsRefreshing(true);
    else setIsLoading(true);
    setIsError(false);
    const result = await apiGet<{ offerings: ServiceOffering[] }>(endpoints.serviceOfferings);
    if (result.ok && result.data) {
      setServices(result.data.offerings ?? []);
    } else {
      setIsError(true);
    }
    setIsLoading(false);
    setIsRefreshing(false);
  }, []);

  useState(() => { void loadServices(); });

  const renderItem = useCallback(({ item }: { item: ServiceOffering }) => (
    <Pressable
      style={styles.card}
      onPress={() => router.push(`/services/${item.id}` as never)}
    >
      <View style={styles.cardHeader}>
        <Briefcase size={16} color={colors.primary} />
        <Text style={styles.category}>{item.category?.name ?? "General"}</Text>
      </View>
      <Text style={styles.cardTitle}>{item.title}</Text>
      {item.description ? (
        <Text style={styles.cardDescription} numberOfLines={2}>{item.description}</Text>
      ) : null}
      <View style={styles.footer}>
        {item.price !== null ? (
          <Text style={styles.price}>
            KES {item.price.toLocaleString()}
            {item.pricing_model ? ` / ${item.pricing_model}` : ""}
          </Text>
        ) : null}
        {item.provider?.full_name ? (
          <Text style={styles.provider}>{item.provider.full_name}</Text>
        ) : null}
      </View>
    </Pressable>
  ), [router]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <ArrowLeft size={24} color={colors.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>Professional Services</Text>
      </View>
      {isLoading ? (
        <LoadingState label="Loading services..." />
      ) : isError ? (
        <ErrorState title="Failed to load" onRetry={() => loadServices()} />
      ) : services.length === 0 ? (
        <EmptyState title="No services available" message="Service offerings will appear here." />
      ) : (
        <FlatList
          data={services}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + spacing[4] }]}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => loadServices(true)}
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
  category: {
    fontSize: typography.metadata,
    fontWeight: "600",
    color: c.secondary,
    textTransform: "uppercase",
  },
  cardTitle: { fontSize: typography.body, fontWeight: "700", color: c.text },
  cardDescription: { fontSize: typography.bodySm, color: c.textSecondary },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: spacing[1],
  },
  price: { fontSize: typography.body, fontWeight: "700", color: c.citron },
  provider: { fontSize: typography.metadata, color: c.textSecondary },
});