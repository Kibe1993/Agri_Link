import { StyleSheet, View, Text, ScrollView, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useState, useCallback } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { spacing, typography, radius, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { ArrowLeft, MapPin, Phone, Mail } from "lucide-react-native";
import { apiGet } from "@/lib/api/api-client";
import { LoadingState, ErrorState, EmptyState } from "@/components/primitives/states";

type SupplierProfile = {
  id: string;
  full_name: string | null;
  profile_image_url: string | null;
  phone_number: string | null;
  email: string | null;
  locality: string | null;
  county_id: string | null;
  organisation_id: string | null;
  created_at: string;
};

export default function SupplierDetailScreen() {
  const colors = useColors();
  const styles = createStyles(colors);
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [supplier, setSupplier] = useState<SupplierProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);

  const loadSupplier = useCallback(async () => {
    setIsLoading(true);
    setIsError(false);
    const result = await apiGet<SupplierProfile>(`/professional/${id}`);
    if (result.ok && result.data) {
      setSupplier(result.data);
    } else {
      setIsError(true);
    }
    setIsLoading(false);
  }, [id]);

  useState(() => { void loadSupplier(); });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <ArrowLeft size={24} color={colors.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>Supplier</Text>
      </View>
      {isLoading ? (
        <LoadingState label="Loading supplier..." />
      ) : isError ? (
        <ErrorState title="Failed to load" onRetry={loadSupplier} />
      ) : !supplier ? (
        <EmptyState title="Supplier not found" message="This supplier may have been removed." />
      ) : (
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing[4] }]}>
          <Text style={styles.name}>{supplier.full_name ?? "Unknown Supplier"}</Text>
          {supplier.locality ? (
            <View style={styles.metaRow}>
              <MapPin size={16} color={colors.textSecondary} />
              <Text style={styles.metaText}>{supplier.locality}</Text>
            </View>
          ) : null}
          {supplier.phone_number ? (
            <View style={styles.metaRow}>
              <Phone size={16} color={colors.textSecondary} />
              <Text style={styles.metaText}>{supplier.phone_number}</Text>
            </View>
          ) : null}
          {supplier.email ? (
            <View style={styles.metaRow}>
              <Mail size={16} color={colors.textSecondary} />
              <Text style={styles.metaText}>{supplier.email}</Text>
            </View>
          ) : null}
          {supplier.organisation_id ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Verified Organisation</Text>
            </View>
          ) : null}
        </ScrollView>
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
  content: { padding: spacing[4], gap: spacing[3] },
  name: { fontSize: typography.cardHeading, fontWeight: "700", color: c.text },
  metaRow: { flexDirection: "row", alignItems: "center", gap: spacing[2] },
  metaText: { fontSize: typography.body, color: c.text },
  badge: {
    backgroundColor: c.secondaryLight,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radius.pill,
    alignSelf: "flex-start",
  },
  badgeText: { fontSize: typography.metadata, color: c.secondary, fontWeight: "600" },
});