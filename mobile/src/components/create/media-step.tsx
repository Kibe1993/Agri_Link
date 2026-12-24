import { useState, useCallback } from "react";
import { StyleSheet, View, Text, Pressable, Image, ScrollView, Alert } from "react-native";
import { colors, spacing, typography, radius, layout } from "@/styles/tokens";
import { Camera, Image as ImageIcon, X } from "lucide-react-native";
import { pickFromGallery, takePhoto, type PickedMedia } from "@/lib/device/media-picker";
import { uploadMedia } from "@/services/media.service";
import {
  UploadProgress,
  type UploadItem,
  type UploadItemStatus,
} from "@/components/feedback/upload-progress";

type Props = {
  listingId: string | null;
  uris: string[];
  onChange: (uris: string[]) => void;
  onUploadStateChange?: (isUploading: boolean, hasErrors: boolean) => void;
};

type LocalUploadItem = UploadItem & { uri: string };

export function MediaStep({ listingId, uris, onChange, onUploadStateChange }: Props) {
  const [uploadItems, setUploadItems] = useState<LocalUploadItem[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const notifyUploadState = useCallback(
    (items: LocalUploadItem[], uploading: boolean) => {
      const hasErrors = items.some((i) => i.status === "error");
      onUploadStateChange?.(uploading, hasErrors);
    },
    [onUploadStateChange],
  );

  const handlePickGallery = async () => {
    const result = await pickFromGallery(8);
    if (!result.ok) {
      Alert.alert("Error", result.error?.message ?? "Could not pick images");
      return;
    }
    if (result.media.length === 0) return;
    await uploadSelected(result.media);
  };

  const handleTakePhoto = async () => {
    const result = await takePhoto();
    if (!result.ok) {
      Alert.alert("Error", result.error?.message ?? "Could not take photo");
      return;
    }
    if (result.media.length === 0) return;
    await uploadSelected(result.media);
  };

  const uploadSelected = async (media: PickedMedia[]) => {
    if (!listingId) {
      const newUris = media.map((m) => m.uri);
      onChange([...uris, ...newUris]);
      return;
    }

    const newItems: LocalUploadItem[] = media.map((m, idx) => ({
      id: `${Date.now()}-${idx}`,
      uri: m.uri,
      filename: m.metadata.filename,
      status: "pending" as UploadItemStatus,
    }));

    setUploadItems((prev) => [...prev, ...newItems]);
    setIsUploading(true);
    notifyUploadState([...uploadItems, ...newItems], true);

    for (let i = 0; i < media.length; i++) {
      const m = media[i];
      if (!m) continue;
      const itemId = newItems[i]?.id;
      if (!itemId) continue;

      setUploadItems((prev) =>
        prev.map((it) => (it.id === itemId ? { ...it, status: "uploading" } : it)),
      );

      const uploadResult = await uploadMedia({
        entityType: "listing",
        entityId: listingId,
        fileUri: m.uri,
        filename: m.metadata.filename,
        mimeType: m.metadata.mimeType,
        sizeBytes: m.metadata.sizeBytes,
        width: m.metadata.width,
        height: m.metadata.height,
        onProgress: (progress) => {
          setUploadItems((prev) =>
            prev.map((it) => (it.id === itemId ? { ...it, progress } : it)),
          );
        },
      });

      if (uploadResult.ok && uploadResult.data) {
        setUploadItems((prev) =>
          prev.map((it) =>
            it.id === itemId ? { ...it, status: "done", progress: 1 } : it,
          ),
        );
        onChange([...uris, m.uri]);
      } else {
        setUploadItems((prev) =>
          prev.map((it) =>
            it.id === itemId
              ? { ...it, status: "error", error: uploadResult.error?.message ?? "Upload failed" }
              : it,
          ),
        );
      }
    }

    setIsUploading(false);
    setUploadItems((prev) => {
      notifyUploadState(prev, false);
      return prev;
    });
  };

  const handleRetry = (id: string) => {
    const item = uploadItems.find((it) => it.id === id);
    if (!item || !listingId) return;
    setUploadItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, status: "uploading", error: undefined } : it)),
    );
    setIsUploading(true);
    notifyUploadState(uploadItems, true);

    uploadMedia({
      entityType: "listing",
      entityId: listingId,
      fileUri: item.uri,
      filename: item.filename,
      mimeType: "image/jpeg",
      sizeBytes: 0,
    }).then((result) => {
      if (result.ok) {
        setUploadItems((prev) =>
          prev.map((it) => (it.id === id ? { ...it, status: "done", progress: 1 } : it)),
        );
      } else {
        setUploadItems((prev) =>
          prev.map((it) =>
            it.id === id ? { ...it, status: "error", error: result.error?.message ?? "Upload failed" } : it,
          ),
        );
      }
      setIsUploading(false);
      setUploadItems((prev) => {
        notifyUploadState(prev, false);
        return prev;
      });
    });
  };

  const handleRemove = (id: string) => {
    const item = uploadItems.find((it) => it.id === id);
    if (!item) return;
    setUploadItems((prev) => prev.filter((it) => it.id !== id));
    onChange(uris.filter((u) => u !== item.uri));
    notifyUploadState(uploadItems.filter((it) => it.id !== id), isUploading);
  };

  const completedUris = uploadItems.filter((it) => it.status === "done").map((it) => it.uri);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Photos</Text>
      <Text style={styles.subtitle}>Add up to 8 photos. The first photo is the cover.</Text>

      <View style={styles.actionRow}>
        <Pressable style={styles.actionButton} onPress={handlePickGallery} disabled={isUploading}>
          <ImageIcon size={24} color={colors.primary} />
          <Text style={styles.actionLabel}>Gallery</Text>
        </Pressable>
        <Pressable style={styles.actionButton} onPress={handleTakePhoto} disabled={isUploading}>
          <Camera size={24} color={colors.primary} />
          <Text style={styles.actionLabel}>Camera</Text>
        </Pressable>
      </View>

      <UploadProgress
        items={uploadItems}
        onRetry={handleRetry}
        onRemove={handleRemove}
      />

      {completedUris.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.previewScroll}>
          <View style={styles.previewRow}>
            {completedUris.map((uri, index) => (
              <View key={uri} style={styles.previewWrapper}>
                <Image source={{ uri }} style={styles.previewImage} />
                {index === 0 ? <Text style={styles.coverBadge}>Cover</Text> : null}
                <Pressable
                  style={styles.removeButton}
                  onPress={() => {
                    const item = uploadItems.find((it) => it.uri === uri);
                    if (item) handleRemove(item.id);
                  }}
                >
                  <X size={16} color={colors.surface} />
                </Pressable>
              </View>
            ))}
          </View>
        </ScrollView>
      ) : uploadItems.length === 0 ? (
        <View style={styles.emptyState}>
          <ImageIcon size={40} color={colors.textSecondary} />
          <Text style={styles.emptyText}>No photos selected yet</Text>
        </View>
      ) : null}
    </View>
  );
}


const styles = StyleSheet.create({
  container: { gap: spacing[3] },
  title: { fontSize: typography.cardHeading, fontWeight: "700", color: colors.text },
  subtitle: { fontSize: typography.bodySm, color: colors.textSecondary },
  actionRow: { flexDirection: "row", gap: spacing[3] },
  actionButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[1],
    padding: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    minHeight: layout.touchTargetMin,
  },
  actionLabel: { fontSize: typography.bodySm, fontWeight: "600", color: colors.primary },
  previewScroll: { flexGrow: 0 },
  previewRow: { flexDirection: "row", gap: spacing[2] },
  previewWrapper: { position: "relative" },
  previewImage: { width: 120, height: 120, borderRadius: radius.md },
  coverBadge: {
    position: "absolute",
    top: 4,
    left: 4,
    fontSize: typography.metadata,
    fontWeight: "700",
    color: colors.surface,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing[1],
    paddingVertical: 2,
    borderRadius: radius.sm,
    overflow: "hidden",
  },
  removeButton: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: radius.pill,
    backgroundColor: colors.error,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[2],
    padding: spacing[6],
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderStyle: "dashed",
  },
  emptyText: { fontSize: typography.bodySm, color: colors.textSecondary },
});