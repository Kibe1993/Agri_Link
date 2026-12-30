import { StyleSheet, View, Text, ScrollView, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useState, useCallback } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { colors, spacing, typography, radius } from "@/styles/tokens";
import { ArrowLeft, Briefcase } from "lucide-react-native";
import { apiGet } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import { LoadingState, ErrorState, EmptyState } from "@/components/primitives/states";

type ServiceOffering = {
  id: string;
  title: string;
  description: string | null;
  pricing_model: string;
  price: number | null;
  category: { id: string; name: string; slug: string } | null;
  provider: { id: string; full_name: string | null; profile_image_url: string | null } | null;
};

export default function ServiceDetailScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [service, setService] = useState<ServiceOffering | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);

  const loadService = useCallback(async () => {
    setIsLoading(true);
    setIsError(false);
    const result = await apiGet<{ offerings: ServiceOffering[] }>(endpoints.serviceOfferings);
    if (result.ok && result.data) {
      const found = result.data.offerings?.find((o) => o.id === id);
      setService(found ?? null);
    } else {
      setIsError(true);
    }
    setIsLoading(false);
  }, [id]);

  useState(() => { void loadService(); });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <ArrowLeft size={24} color={colors.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>Service</Text>
      </View>
      {isLoading ? (
        <LoadingState label="Loading service..." />
      ) : isError ? (
        <ErrorState title="Failed to load" onRetry={loadService} />
      ) : !service ? (
        <EmptyState title="Service not found" message="This service may have been removed." />
      ) : (
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing[4] }]}>
          <View style={styles.cardHeader}>
            <Briefcase size={20} color={colors.primary} />
            <Text style={styles.category}>{service.category?.name ?? "General"}</Text>
          </View>
          <Text style={styles.title}>{service.title}</Text>
          {service.price !== null ? (
            <Text style={styles.price}>
              KES {service.price.toLocaleString()}
              {service.pricing_model ? ` / ${service.pricing_model}` : ""}
            </Text>
          ) : null}
          {service.description ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Description</Text>
              <Text style={styles.description}>{service.description}</Text>
            </View>
          ) : null}
          {service.provider ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Provider</Text>
              <Text style={styles.providerName}>{service.provider.full_name ?? "Unknown"}</Text>
            </View>
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.ivory },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    padding: spacing[4],
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: { fontSize: typography.cardHeading, fontWeight: "700", color: colors.text },
  content: { padding: spacing[4], gap: spacing[3] },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: spacing[2] },
  category: {
    fontSize: typography.metadata,
    fontWeight: "600",
    color: colors.secondary,
    textTransform: "uppercase",
  },
  title: { fontSize: typography.cardHeading, fontWeight: "700", color: colors.text },
  price: { fontSize: 24, fontWeight: "700", color: colors.citron },
  section: { marginTop: spacing[4], gap: spacing[2] },
  sectionTitle: {
    fontSize: typography.bodySm,
    fontWeight: "600",
    color: colors.textSecondary,
    textTransform: "uppercase",
  },
  description: {
    fontSize: typography.body,
    color: colors.text,
    lineHeight: typography.body * typography.lineHeightRelaxed,
  },
  providerName: { fontSize: typography.body, fontWeight: "600", color: colors.text },
});