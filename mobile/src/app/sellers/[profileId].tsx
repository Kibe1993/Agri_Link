import { StyleSheet, View, Text, ScrollView, Pressable, Image } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useState, useCallback } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { spacing, typography, radius, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { ArrowLeft, MapPin } from "lucide-react-native";
import { getPublicProfile } from "@/services/profile.service";
import { LoadingState, ErrorState, EmptyState } from "@/components/primitives/states";

export default function SellerProfileScreen() {
  const colors = useColors();
  const styles = createStyles(colors);
  const insets = useSafeAreaInsets();
  const { profileId } = useLocalSearchParams<{ profileId: string }>();
  const router = useRouter();
  const [profile, setProfile] = useState<{
    full_name: string | null;
    profile_image_url: string | null;
    profile_description: string | null;
    locality: string | null;

  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);

  const loadProfile = useCallback(async () => {
    setIsLoading(true);
    setIsError(false);
    const result = await getPublicProfile(profileId ?? "");
    if (result.ok && result.data) {
      setProfile(result.data.profile ?? null);
    } else {
      setIsError(true);
    }
    setIsLoading(false);
  }, [profileId]);

  useState(() => { void loadProfile(); });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <ArrowLeft size={24} color={colors.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>Seller Profile</Text>
      </View>
      {isLoading ? (
        <LoadingState label="Loading profile..." />
      ) : isError ? (
        <ErrorState title="Failed to load" onRetry={loadProfile} />
      ) : !profile ? (
        <EmptyState title="Seller not found" message="This seller may have been removed." />
      ) : (
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing[4] }]}>
          <View style={styles.avatarRow}>
            {profile.profile_image_url ? (
              <Image source={{ uri: profile.profile_image_url }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarText}>
                  {(profile.full_name ?? "?").charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
            <View style={styles.nameInfo}>
              <Text style={styles.name}>{profile.full_name ?? "Anonymous Seller"}</Text>

            </View>
          </View>
          {profile.locality ? (
            <View style={styles.metaRow}>
              <MapPin size={16} color={colors.textSecondary} />
              <Text style={styles.metaText}>{profile.locality}</Text>
            </View>
          ) : null}
          {profile.profile_description ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>About</Text>
              <Text style={styles.description}>{profile.profile_description}</Text>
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
  avatarRow: { flexDirection: "row", alignItems: "center", gap: spacing[3] },
  avatar: { width: 64, height: 64, borderRadius: 32 },
  avatarFallback: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: c.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 28, fontWeight: "700", color: c.surface },
  nameInfo: { gap: 2 },
  name: { fontSize: typography.cardHeading, fontWeight: "700", color: c.text },
  accountType: { fontSize: typography.bodySm, color: c.textSecondary },
  metaRow: { flexDirection: "row", alignItems: "center", gap: spacing[2] },
  metaText: { fontSize: typography.body, color: c.text },
  section: { marginTop: spacing[4], gap: spacing[2] },
  sectionTitle: {
    fontSize: typography.bodySm,
    fontWeight: "600",
    color: c.textSecondary,
    textTransform: "uppercase",
  },
  description: {
    fontSize: typography.body,
    color: c.text,
    lineHeight: typography.body * typography.lineHeightRelaxed,
  },
});