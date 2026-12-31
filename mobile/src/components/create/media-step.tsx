import { useState, useCallback, useRef, useMemo } from "react";
import { StyleSheet, View, Text, Pressable, Image, ScrollView, Alert } from "react-native";
import { spacing, typography, radius, layout, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { Camera, Image as ImageIcon, X, Video, FileText } from "lucide-react-native";
import { pickFromGallery, takePhoto, pickVideoFromGallery, pickDocument, type PickedMedia } from "@/lib/device/media-picker";
import { uploadMedia } from "@/services/media.service";
import {
  UploadProgress,
  type UploadItem,
  type UploadItemStatus,
} from "@/components/feedback/upload-progress";
import { COUNT_LIMITS } from "@/types/media.types";

type Props = {
  listingId: string | null;
  uris: string[];
  onChange: (uris: string[]) => void;
  onUploadStateChange?: (isUploading: boolean, hasErrors: boolean) => void;
};

type LocalUploadItem = UploadItem & { uri: string; mediaType: string; mimeType: string; sizeBytes: number };

export function MediaStep({ listingId, uris, onChange, onUploadStateChange }: Props) {
  const colors = useColors();
  const styles = createStyles(colors);
  const [uploadItems, setUploadItems] = useState<LocalUploadItem[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  // Track accumulated URIs in a ref to avoid stale-closure overwrites when
  // multiple uploads complete in the same uploadSelected() invocation.
  const accumulatedUrisRef = useRef<string[]>(uris);

  const notifyUploadState = useCallback(
    (items: LocalUploadItem[], uploading: boolean) => {
      const hasErrors = items.some((i) => i.status === "error");
      onUploadStateChange?.(uploading, hasErrors);
    },
    [onUploadStateChange],
  );

  const handlePickGallery = async () => {
    const result = await pickFromGallery(4);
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

  const handlePickVideo = async () => {
    const result = await pickVideoFromGallery();
    if (!result.ok) {
      Alert.alert("Error", result.error?.message ?? "Could not pick video");
      return;
    }
    if (result.media.length === 0) return;
    await uploadSelected(result.media);
  };

  const handlePickDocument = async () => {
    const result = await pickDocument();
    if (!result.ok) {
      Alert.alert("Error", result.error?.message ?? "Could not pick document");
      return;
    }
    if (result.media.length === 0) return;
    await uploadSelected(result.media);
  };

  const uploadSelected = async (media: PickedMedia[]) => {
    // Sync ref with current prop at the start of each batch
    accumulatedUrisRef.current = uris;

    if (!listingId) {
      const newUris = media.map((m) => m.uri);
      const combined = [...accumulatedUrisRef.current, ...newUris];
      accumulatedUrisRef.current = combined;
      onChange(combined);
      return;
    }

    const newItems: LocalUploadItem[] = media.map((m, idx) => ({
      id: `${Date.now()}-${idx}`,
      uri: m.uri,
      filename: m.metadata.filename,
      mediaType: m.metadata.mediaType,
      mimeType: m.metadata.mimeType,
      sizeBytes: m.metadata.sizeBytes,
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
        mediaType: m.metadata.mediaType,
        durationSeconds: m.metadata.durationSeconds,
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
        const combined = [...accumulatedUrisRef.current, m.uri];
        accumulatedUrisRef.current = combined;
        onChange(combined);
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
      mimeType: item.mimeType,
      sizeBytes: item.sizeBytes,
      mediaType: item.mediaType as "image" | "video" | "document",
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

  // Remove by URI — works for both uploaded items and restored URIs that
  // have no corresponding uploadItem (e.g. after navigating away and back).
  const handleRemoveByUri = useCallback(
    (uri: string) => {
      setUploadItems((prev) => prev.filter((it) => it.uri !== uri));
      onChange(uris.filter((u) => u !== uri));
      notifyUploadState(uploadItems.filter((it) => it.uri !== uri), isUploading);
    },
    [uris, uploadItems, onChange, notifyUploadState],
  );

  // Preview items are derived from the `uris` prop (which persists across
  // unmount/remount) rather than `uploadItems` (local state that resets on
  // unmount).  We merge in upload status/progress from `uploadItems` so
  // in-flight uploads still show their overlay.
  const previewItems = useMemo(
    () =>
      uris.map((uri, index) => {
        const uploadItem = uploadItems.find((it) => it.uri === uri);
        return {
          id: uploadItem?.id ?? `uri-${index}`,
          uri,
          status: (uploadItem?.status ?? "done") as UploadItemStatus,
          progress: uploadItem?.progress,
        };
      }),
    [uris, uploadItems],
  );


  return (
    <View style={styles.container}>
      <Text style={styles.title}>Photos & Media</Text>
      <Text style={styles.subtitle}>Add up to {COUNT_LIMITS.image} photos, 1 video, or up to {COUNT_LIMITS.document} documents. First photo is the cover.</Text>

      <View style={styles.actionRow}>
        <Pressable style={styles.actionButton} onPress={handlePickGallery} disabled={isUploading}>
          <ImageIcon size={24} color={colors.primary} />
          <Text style={styles.actionLabel}>Gallery</Text>
        </Pressable>
        <Pressable style={styles.actionButton} onPress={handleTakePhoto} disabled={isUploading}>
          <Camera size={24} color={colors.primary} />
          <Text style={styles.actionLabel}>Camera</Text>
        </Pressable>
        <Pressable style={styles.actionButton} onPress={handlePickVideo} disabled={isUploading}>
          <Video size={24} color={colors.primary} />
          <Text style={styles.actionLabel}>Video</Text>
        </Pressable>
        <Pressable style={styles.actionButton} onPress={handlePickDocument} disabled={isUploading}>
          <FileText size={24} color={colors.primary} />
          <Text style={styles.actionLabel}>Document</Text>
        </Pressable>
      </View>

      <UploadProgress
        items={uploadItems}
        onRetry={handleRetry}
        onRemove={handleRemove}
      />

      {previewItems.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.previewScroll}>
          <View style={styles.previewRow}>
            {previewItems.map((item, index) => (
              <View key={item.id} style={styles.previewWrapper}>
                <Image source={{ uri: item.uri }} style={styles.previewImage} />
                {item.status === "uploading" ? (
                  <View style={styles.statusOverlay}>
                    <Text style={styles.statusText}>{Math.round((item.progress ?? 0) * 100)}%</Text>
                  </View>
                ) : item.status === "error" ? (
                  <View style={[styles.statusOverlay, { backgroundColor: colors.error }]}>
                    <Text style={styles.statusText}>Failed</Text>
                  </View>
                ) : null}
                {item.status === "done" && index === 0 ? (
                  <Text style={styles.coverBadge}>Cover</Text>
                ) : null}
                <Pressable
                  style={styles.removeButton}
                  onPress={() => handleRemoveByUri(item.uri)}
                >
                  <X size={16} color={colors.surface} />
                </Pressable>
              </View>
            ))}
          </View>
        </ScrollView>
      ) : (
        <View style={styles.emptyState}>
          <ImageIcon size={40} color={colors.textSecondary} />
          <Text style={styles.emptyText}>No photos selected yet</Text>
        </View>
      )}
    </View>
  );
}


const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { gap: spacing[3] },
  title: { fontSize: typography.cardHeading, fontWeight: "700", color: c.text },
  subtitle: { fontSize: typography.bodySm, color: c.textSecondary },
  actionRow: { flexDirection: "row", gap: spacing[3] },
  actionButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[1],
    padding: spacing[3],
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.md,
    backgroundColor: c.surface,
    minHeight: layout.touchTargetMin,
  },
  actionLabel: { fontSize: typography.bodySm, fontWeight: "600", color: c.primary },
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
    color: c.surface,
    backgroundColor: c.primary,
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
    backgroundColor: c.error,
    alignItems: "center",
    justifyContent: "center",
  },
  statusOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radius.md,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  statusText: {
    fontSize: typography.bodySm,
    fontWeight: "700",
    color: c.surface,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[2],
    padding: spacing[6],
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.md,
    borderStyle: "dashed",
  },
  emptyText: { fontSize: typography.bodySm, color: c.textSecondary },
});