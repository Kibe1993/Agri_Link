import { StyleSheet, View, Text, ScrollView, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useState, useCallback } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { colors, spacing, typography, radius } from "@/styles/tokens";
import { ArrowLeft, Building2, ExternalLink } from "lucide-react-native";
import * as WebBrowser from "expo-web-browser";
import { apiGet } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import { LoadingState, ErrorState, EmptyState } from "@/components/primitives/states";

type InstitutionalOffering = {
  id: string;
  title: string;
  description: string | null;
  offering_type: string;
  application_method: string;
  external_application_url: string | null;
  loan_amount_min: number | null;
  loan_amount_max: number | null;
  interest_rate_min: number | null;
  interest_rate_max: number | null;
};

export default function InstitutionDetailScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [offering, setOffering] = useState<InstitutionalOffering | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);

  const loadOffering = useCallback(async () => {
    setIsLoading(true);
    setIsError(false);
    const result = await apiGet<{ offerings: InstitutionalOffering[] }>(endpoints.institutionalOfferings);
    if (result.ok && result.data) {
      const found = result.data.offerings?.find((o) => o.id === id);
      setOffering(found ?? null);
    } else {
      setIsError(true);
    }
    setIsLoading(false);
  }, [id]);

  useState(() => { void loadOffering(); });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <ArrowLeft size={24} color={colors.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>Institution</Text>
      </View>
      {isLoading ? (
        <LoadingState label="Loading..." />
      ) : isError ? (
        <ErrorState title="Failed to load" onRetry={loadOffering} />
      ) : !offering ? (
        <EmptyState title="Not found" message="This offering may have been removed." />
      ) : (
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing[4] }]}>
          <View style={styles.cardHeader}>
            <Building2 size={20} color={colors.primary} />
            <Text style={styles.offeringType}>{offering.offering_type.replace(/_/g, " ")}</Text>
          </View>
          <Text style={styles.title}>{offering.title}</Text>
          {offering.description ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Description</Text>
              <Text style={styles.description}>{offering.description}</Text>
            </View>
          ) : null}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Terms</Text>
            {offering.loan_amount_min !== null && offering.loan_amount_max !== null ? (
              <Text style={styles.detail}>
                Amount: KES {offering.loan_amount_min.toLocaleString()} – {offering.loan_amount_max.toLocaleString()}
              </Text>
            ) : null}
            {offering.interest_rate_min !== null ? (
              <Text style={styles.detail}>
                Interest: {offering.interest_rate_min}%
                {offering.interest_rate_max !== null ? ` – ${offering.interest_rate_max}%` : ""}
              </Text>
            ) : null}
            <Text style={styles.detail}>Application: {offering.application_method.replace(/_/g, " ")}</Text>
          </View>
          {offering.external_application_url ? (
            <Pressable
              style={styles.applyButton}
              onPress={() => WebBrowser.openBrowserAsync(offering.external_application_url!)}
            >
              <ExternalLink size={16} color={colors.surface} />
              <Text style={styles.applyButtonText}>Apply now</Text>
            </Pressable>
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
  offeringType: {
    fontSize: typography.metadata,
    fontWeight: "600",
    color: colors.secondary,
    textTransform: "uppercase",
  },
  title: { fontSize: typography.cardHeading, fontWeight: "700", color: colors.text },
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
  detail: { fontSize: typography.body, color: colors.text },
  applyButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[2],
    paddingVertical: spacing[3],
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    marginTop: spacing[4],
  },
  applyButtonText: { fontSize: typography.body, color: colors.surface, fontWeight: "700" },
});