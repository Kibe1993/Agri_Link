import { StyleSheet, View, Text, Pressable, FlatList, Alert, Image } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Link } from "expo-router";
import { useCallback } from "react";
import { useUser } from "@clerk/expo";
import { colors, spacing, typography, radius } from "@/styles/tokens";
import { Heart, Package } from "lucide-react-native";
import { useSavedListings } from "@/lib/query/hooks/use-profile";
import { useRemoveFavorite } from "@/lib/query/hooks/use-interactions";
import { LoadingState, ErrorState, EmptyState } from "@/components/primitives/states";

export default function SavedListingsScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useUser();
  const username = user?.username ?? null;
  const { data: saved, isLoading, isError, error, refetch } = useSavedListings(username);
  const removeMutation = useRemoveFavorite();

  const items = saved?.items ?? [];

  const handleRemove = useCallback((listingId: string) => {
    Alert.alert("Remove saved listing", "Remove this listing from your saved list?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => removeMutation.mutate(listingId),
      },
    ]);
  }, [removeMutation]);

  if (isLoading) {
    return <View style={styles.container}><LoadingState label="Loading saved listings..." /></View>;
  }
  if (isError) {
    return (
      <View style={styles.container}>
        <ErrorState title="Failed to load" message={error?.message} onRetry={() => refetch()} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Saved Listings</Text>
      </View>

      {items.length === 0 ? (
        <EmptyState
          title="No saved listings"
          message="Tap the heart on a listing to save it for later"
        />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.listing_id}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + spacing[4] }]}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Link href={`/listing/${item.listing_id}`} asChild>
                <Pressable style={styles.cardBody}>
                  <View style={styles.thumbnail}>
                    {item.primary_image_url ? (
                      <Image source={{ uri: item.primary_image_url }} style={styles.thumbnailImage} />
                    ) : (
                      <Package size={20} color={colors.textSecondary} />
                    )}
                  </View>
                  <View style={styles.cardInfo}>
                    <Text style={styles.cardTitle} numberOfLines={2}>
                      {item.title ?? `Listing ${item.listing_id.slice(0, 8)}`}
                    </Text>
                    <Text style={styles.cardSubtitle}>
                      {item.price != null ? `KES ${item.price.toLocaleString()}` : "Tap to view"}
                    </Text>
                  </View>
                </Pressable>
              </Link>
              <Pressable
                style={styles.removeButton}
                onPress={() => handleRemove(item.listing_id)}
                hitSlop={8}
              >
                <Heart size={18} color={colors.error} fill={colors.error} />
              </Pressable>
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
    padding: spacing[4],
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { fontSize: typography.cardHeading, fontWeight: "700", color: colors.primary },
  list: { padding: spacing[4], gap: spacing[3] },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  cardBody: { flex: 1, flexDirection: "row", padding: spacing[3], gap: spacing[3], alignItems: "center" },
  thumbnail: {
    width: 48,
    height: 48,
    borderRadius: radius.sm,
    backgroundColor: colors.secondaryLight,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  thumbnailImage: {
    width: 48,
    height: 48,
    borderRadius: radius.sm,
  },
  cardInfo: { flex: 1, gap: 2 },
  cardTitle: { fontSize: typography.body, fontWeight: "600", color: colors.text },
  cardSubtitle: { fontSize: typography.metadata, color: colors.textSecondary },
  removeButton: {
    padding: spacing[3],
  },
});