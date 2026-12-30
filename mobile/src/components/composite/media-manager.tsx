import { useState, useCallback, useMemo } from "react";
import { StyleSheet, View, Text, Pressable, ScrollView, Image, Alert, ActivityIndicator } from "react-native";
import { spacing, typography, radius, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { Star, ChevronUp, ChevronDown, Trash2 } from "lucide-react-native";
import { getThumbnailUrl } from "@/lib/cloudinary/transforms";
import {
  getMediaAssets,
  setPrimaryMedia,
  reorderMedia,
  deleteMedia,
} from "@/services/media.service";
import type { MediaAsset } from "@/types/media.types";

interface MediaManagerProps {
  listingId: string;
  onMediaChanged?: () => void;
  editable?: boolean;
}

export function MediaManager({ listingId, onMediaChanged, editable = true }: MediaManagerProps) {
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);

  const loadAssets = useCallback(async () => {
    setIsLoading(true);
    const result = await getMediaAssets("listing", listingId);
    if (result.ok && result.data) {
      const sorted = [...result.data].sort((a, b) => {
        if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
        return a.displayOrder - b.displayOrder;
      });
      setAssets(sorted);
    }
    setIsLoading(false);
  }, [listingId]);

  useMemo(() => {
    void loadAssets();
  }, [loadAssets]);

  const handleSetPrimary = useCallback(async (mediaId: string) => {
    setIsBusy(true);
    const result = await setPrimaryMedia(mediaId);
    setIsBusy(false);
    if (result.ok) {
      await loadAssets();
      onMediaChanged?.();
    } else {
      Alert.alert("Error", result.error?.message ?? "Failed to set primary image");
    }
  }, [loadAssets, onMediaChanged]);

  const handleReorder = useCallback(async (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= assets.length) return;
    const reordered = [...assets];
    const [moved] = reordered.splice(index, 1);
    if (!moved) return;
    reordered.splice(targetIndex, 0, moved);
    setAssets(reordered);

    setIsBusy(true);
    const result = await reorderMedia(
      "listing",
      listingId,
      reordered.map((a) => a.id),
    );
    setIsBusy(false);
    if (!result.ok) {
      Alert.alert("Error", result.error?.message ?? "Failed to reorder");
      await loadAssets();
    }
  }, [assets, listingId, loadAssets]);

  const handleDelete = useCallback(async (mediaId: string) => {
    Alert.alert("Delete media", "Remove this media from the listing?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          setIsBusy(true);
          const result = await deleteMedia(mediaId);
          setIsBusy(false);
          if (result.ok) {
            await loadAssets();
            onMediaChanged?.();
          } else {
            Alert.alert("Error", result.error?.message ?? "Failed to delete");
          }
        },
      },
    ]);
  }, [loadAssets, onMediaChanged]);

  if (isLoading) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Images</Text>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (assets.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Images</Text>
        <Text style={styles.empty}>No images uploaded yet.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Images</Text>
      <Text style={styles.hint}>Tap the star to set the cover image. Use arrows to reorder.</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll}>
        <View style={styles.row}>
          {assets.map((asset, index) => (
            <View key={asset.id} style={styles.itemWrapper}>
              <Image
                source={{ uri: getThumbnailUrl(asset.publicUrl) ?? asset.publicUrl }}
                style={styles.thumbnail}
              />
              {asset.isPrimary ? (
                <View style={styles.primaryBadge}>
                  <Star size={8} color={colors.surface} fill={colors.surface} />
                  <Text style={styles.primaryText}>Cover</Text>
                </View>
              ) : null}
              <View style={styles.itemActions}>
                {editable ? (
                  <>
                    <Pressable
                      style={styles.actionBtn}
                      onPress={() => handleSetPrimary(asset.id)}
                      disabled={isBusy || asset.isPrimary}
                      hitSlop={4}
                    >
                      <Star
                        size={14}
                        color={asset.isPrimary ? colors.copper : colors.textSecondary}
                        fill={asset.isPrimary ? colors.copper : "none"}
                      />
                    </Pressable>
                    <Pressable
                      style={styles.actionBtn}
                      onPress={() => handleReorder(index, "up")}
                      disabled={isBusy || index === 0}
                      hitSlop={4}
                    >
                      <ChevronUp size={14} color={index === 0 ? colors.textSecondary : colors.primary} />
                    </Pressable>
                    <Pressable
                      style={styles.actionBtn}
                      onPress={() => handleReorder(index, "down")}
                      disabled={isBusy || index === assets.length - 1}
                      hitSlop={4}
                    >
                      <ChevronDown
                        size={14}
                        color={index === assets.length - 1 ? colors.textSecondary : colors.primary}
                      />
                    </Pressable>
                    <Pressable
                      style={styles.actionBtn}
                      onPress={() => handleDelete(asset.id)}
                      disabled={isBusy}
                      hitSlop={4}
                    >
                      <Trash2 size={14} color={colors.error} />
                    </Pressable>
                  </>
                ) : null}
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { gap: spacing[2] },
  title: { fontSize: typography.cardHeading, fontWeight: "700", color: c.text },
  hint: { fontSize: typography.metadata, color: c.textSecondary },
  empty: { fontSize: typography.bodySm, color: c.textSecondary },
  scroll: { flexGrow: 0 },
  row: { flexDirection: "row", gap: spacing[2] },
  itemWrapper: { position: "relative" },
  thumbnail: {
    width: 100,
    height: 100,
    borderRadius: radius.md,
    backgroundColor: c.secondaryLight,
  },
  primaryBadge: {
    position: "absolute",
    top: 4,
    left: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    backgroundColor: c.copper,
    paddingHorizontal: spacing[1],
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  primaryText: { fontSize: 9, fontWeight: "700", color: c.surface },
  itemActions: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: spacing[1],
    gap: 2,
  },
  actionBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },
});