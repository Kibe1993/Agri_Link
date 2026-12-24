import { StyleSheet, View, Text, Pressable, FlatList, Alert } from "react-native";
import { Link } from "expo-router";
import { useCallback } from "react";
import { useUser } from "@clerk/expo";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { colors, spacing, typography, radius, layout } from "@/styles/tokens";
import { Plus, Trash2, Pencil, Package } from "lucide-react-native";
import { useProfile } from "@/lib/query/hooks/use-profile";
import { useDeleteListing } from "@/lib/query/hooks/use-listing";
import { LoadingState, ErrorState, EmptyState } from "@/components/primitives/states";
import { apiGet } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";
import type { ListingSummary } from "@/types/search.types";

async function getMyListings(username: string): Promise<ApiResult<ListingSummary[]>> {
  return apiGet<ListingSummary[]>(`${endpoints.profile(username)}/listings`);
}

const STATUS_COLORS: Record<string, string> = {
  active: colors.success,
  draft: colors.textSecondary,
  paused: colors.warning,
  sold: colors.secondary,
  expired: colors.textSecondary,
  pending_review: colors.copper,
  corrections_requested: colors.error,
  rejected: colors.error,
};

export default function MyListingsScreen() {
  const { user } = useUser();
  const username = user?.username ?? null;
  const { data: profile } = useProfile(username);
  const deleteMutation = useDeleteListing();
  const queryClient = useQueryClient();

  const { data: listings, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["my-listings", profile?.username],
    queryFn: async () => {
      if (!profile?.username) throw new Error("Username required");
      const result = await getMyListings(profile.username);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to load listings");
      }
      return result.data;
    },
    enabled: !!profile?.username,
  });

  const handleDelete = useCallback((id: string, title: string) => {
    Alert.alert("Delete listing", `Delete "${title}"? This cannot be undone.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          deleteMutation.mutate(id, {
            onSuccess: () => {
              queryClient.invalidateQueries({ queryKey: ["my-listings"] });
            },
          });
        },
      },
    ]);
  }, [deleteMutation, queryClient]);

  if (isLoading) {
    return <View style={styles.container}><LoadingState label="Loading your listings..." /></View>;
  }
  if (isError) {
    return (
      <View style={styles.container}>
        <ErrorState title="Failed to load" message={error?.message} onRetry={() => refetch()} />
      </View>
    );
  }

  const items = listings ?? [];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>My Listings</Text>
        <Link href="/(tabs)/create" asChild>
          <Pressable style={styles.createButton}>
            <Plus size={18} color={colors.surface} />
            <Text style={styles.createText}>New</Text>
          </Pressable>
        </Link>
      </View>

      {items.length === 0 ? (
        <EmptyState title="No listings yet" message="Create your first listing to get started" />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Link href={`/listing/${item.id}`} asChild>
                <Pressable style={styles.cardBody}>
                  <View style={styles.cardLeft}>
                    {item.primary_image_url ? (
                      <View style={styles.thumbnail} />
                    ) : (
                      <View style={[styles.thumbnail, styles.thumbnailEmpty]}>
                        <Package size={20} color={colors.textSecondary} />
                      </View>
                    )}
                  </View>
                  <View style={styles.cardInfo}>
                    <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
                    <Text style={styles.cardPrice}>KES {item.price.toLocaleString()}</Text>
                    <View style={styles.statusRow}>
                      <View style={[styles.statusDot, { backgroundColor: STATUS_COLORS[item.condition] ?? colors.textSecondary }]} />
                      <Text style={styles.statusText}>{item.condition}</Text>
                    </View>
                  </View>
                </Pressable>
              </Link>
              <View style={styles.cardActions}>
                <Link href={`/profile/listings/${item.id}/edit`} asChild>
                  <Pressable style={styles.actionButton} hitSlop={8}>
                    <Pencil size={16} color={colors.primary} />
                  </Pressable>
                </Link>
                <Pressable
                  style={styles.actionButton}
                  onPress={() => handleDelete(item.id, item.title)}
                  hitSlop={8}
                >
                  <Trash2 size={16} color={colors.error} />
                </Pressable>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.ivory },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing[4],
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { fontSize: typography.cardHeading, fontWeight: "700", color: colors.primary },
  createButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    backgroundColor: colors.primary,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.md,
    minHeight: layout.touchTargetMin,
  },
  createText: { fontSize: typography.bodySm, color: colors.surface, fontWeight: "600" },
  list: { padding: spacing[4], gap: spacing[3] },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  cardBody: { flexDirection: "row", padding: spacing[3], gap: spacing[3] },
  cardLeft: {},
  thumbnail: {
    width: 56,
    height: 56,
    borderRadius: radius.sm,
    backgroundColor: colors.secondaryLight,
  },
  thumbnailEmpty: { alignItems: "center", justifyContent: "center" },
  cardInfo: { flex: 1, gap: 2 },
  cardTitle: { fontSize: typography.body, fontWeight: "600", color: colors.text },
  cardPrice: { fontSize: typography.bodySm, color: colors.primary, fontWeight: "600" },
  statusRow: { flexDirection: "row", alignItems: "center", gap: spacing[1], marginTop: 2 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: typography.metadata, color: colors.textSecondary, textTransform: "capitalize" },
  cardActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: spacing[2],
    paddingHorizontal: spacing[3],
    paddingBottom: spacing[3],
  },
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.secondaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
});