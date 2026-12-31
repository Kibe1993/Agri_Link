import {
  StyleSheet,
  View,
  Text,
  Pressable,
  Modal,
  ActivityIndicator,
  Image,
  Dimensions,
  Alert,
} from "react-native";
import { useState, useCallback, useMemo } from "react";
import { spacing, typography, radius, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { ImageIcon, FileText, Download, ChevronDown } from "lucide-react-native";
import type { MediaItem, MediaItemType } from "@/components/composite/media-types";
import { MediaThumbnailGrid } from "@/components/composite/media-thumbnail-grid";
import { FullScreenImageViewer } from "@/components/composite/full-screen-image-viewer";
import { ListingVideoPlayer } from "@/components/composite/listing-video-player";

// expo-file-system SDK 58: Paths.cache (Directory) + File.downloadFileAsync()
let FSPaths: typeof import("expo-file-system").Paths | null = null;
let FSFile: typeof import("expo-file-system").File | null = null;
try {
  const fs = require("expo-file-system");
  FSPaths = fs.Paths;
  FSFile = fs.File;
} catch {
  FSPaths = null;
  FSFile = null;
}

let Sharing: typeof import("expo-sharing") | null = null;
try { Sharing = require("expo-sharing"); } catch { Sharing = null; }

const SCREEN_WIDTH = Dimensions.get("window").width;

type Props = {
  items: MediaItem[];
  listingTitle: string;
};

/**
 * Professional listing media gallery — main image + thumbnail grid (not carousel).
 *
 * Layout:
 * ┌─────────────────────────────┐
 * │                             │
 * │      Main image / video     │  ← tapping image opens full-screen viewer
 * │                             │     (pinch-to-zoom, double-tap, swipe-to-dismiss)
 * ├─────────────────────────────┤
 * │ [thumb] [thumb] [thumb] ... │  ← horizontal scroll, active highlighted
 * └─────────────────────────────┘
 *
 * No visible swipe arrows or carousel navigation icons.
 * Navigation is via the thumbnail grid only.
 *
 * For videos, a Facebook-style inline player with custom controls is used.
 * For documents, a tap-to-download placeholder is shown.
 */
export function ListingMediaGallery({ items, listingTitle }: Props) {
  const colors = useColors();
  const styles = createStyles(colors);
  const [activeIndex, setActiveIndex] = useState(0);
  const [docModal, setDocModal] = useState<{ url: string; filename: string } | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  // Partition items by type for the full-screen viewer (images only)
  const imageUrls = useMemo(
    () =>
      items
        .filter((item) => (item.mediaType ?? "image") === "image")
        .map((item) => item.url),
    [items],
  );

  // Clamp activeIndex to valid range (defensive against out-of-bounds after item removal)
  const clampedIndex = Math.max(0, Math.min(activeIndex, items.length - 1));
  const activeItem = items[clampedIndex];
  const activeType: MediaItemType = activeItem?.mediaType ?? "image";

  // Index of the active image within the image-only array (for galeria)
  const activeImageIndex = useMemo(() => {
    if (activeType !== "image") return 0;
    let imageIdx = 0;
    for (let i = 0; i < clampedIndex && i < items.length; i++) {
      if ((items[i]?.mediaType ?? "image") === "image") imageIdx++;
    }
    return imageIdx;
  }, [clampedIndex, activeType, items]);

  const handleSelectThumbnail = useCallback((index: number) => {
    setActiveIndex(index);
  }, []);

  const handleImageIndexChange = useCallback((index: number) => {
    // Map image-only index back to all-items index
    let imageCount = 0;
    for (let i = 0; i < items.length; i++) {
      if ((items[i]?.mediaType ?? "image") === "image") {
        if (imageCount === index) {
          setActiveIndex(i);
          return;
        }
        imageCount++;
      }
    }
  }, [items]);

  const handleImageDismiss = useCallback(() => {
    // No-op — activeIndex is already updated via handleImageIndexChange
  }, []);

  const handleItemPress = useCallback((item: MediaItem) => {
    const type = item.mediaType ?? "image";
    if (type === "document") {
      setDocModal({ url: item.url, filename: item.filename ?? "document" });
    }
    // Images: handled by FullScreenImageViewer's tap-to-open
    // Videos: handled by ListingVideoPlayer's tap-to-toggle-controls
  }, []);

  const handleDownloadDoc = useCallback(async (url: string, filename: string) => {
    if (!FSPaths || !FSFile || !Sharing) {
      Alert.alert("Not available", "Document sharing requires a native app rebuild.");
      return;
    }
    setIsDownloading(true);
    try {
      const downloadedFile = await FSFile.downloadFileAsync(url, FSPaths.cache, { idempotent: true });
      await Sharing.shareAsync(downloadedFile.uri, { dialogTitle: filename });
    } catch {
      // ignore sharing errors
    } finally {
      setIsDownloading(false);
      setDocModal(null);
    }
  }, []);

  if (items.length === 0 || !activeItem) {
    return (
      <View style={styles.empty}>
        <ImageIcon size={48} color={colors.textSecondary} />
        <Text style={styles.emptyText}>No media</Text>
      </View>
    );
  }

  const mainImageStyle = {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH * 0.75,
  };

  return (
    <View style={styles.container}>
      {/* Main display area */}
      <View style={styles.mainArea}>
        {activeType === "image" ? (
          <FullScreenImageViewer
            images={imageUrls}
            activeIndex={activeImageIndex}
            onIndexChange={handleImageIndexChange}
            onDismiss={handleImageDismiss}
            width={SCREEN_WIDTH}
            variant="detail"
            alt={activeItem?.alt ?? listingTitle}
          />
        ) : activeType === "video" ? (
          <ListingVideoPlayer
            url={activeItem.url}
            thumbnailUrl={activeItem.thumbnailUrl}
            alt={activeItem?.alt ?? listingTitle}
            style={mainImageStyle}
          />
        ) : (
          <Pressable style={styles.mainArea} onPress={() => activeItem && handleItemPress(activeItem)}>
            <View style={[mainImageStyle, styles.docPlaceholder]}>
              <FileText size={48} color={colors.primary} />
              <Text style={styles.docFilename} numberOfLines={2}>
                {activeItem?.filename ?? "Document"}
              </Text>
              <View style={styles.docBadge}>
                <Download size={12} color={colors.surface} />
                <Text style={styles.docBadgeText}>Tap to view</Text>
              </View>
            </View>
          </Pressable>
        )}
      </View>

      {/* Thumbnail grid */}
      <MediaThumbnailGrid
        items={items}
        activeIndex={activeIndex}
        onSelect={handleSelectThumbnail}
      />

      {/* Document viewer modal */}
      {docModal ? (
        <Modal visible transparent animationType="fade" onRequestClose={() => setDocModal(null)}>
          <View style={styles.docModal}>
            <Pressable style={styles.docModalClose} onPress={() => setDocModal(null)} hitSlop={12}>
              <ChevronDown size={28} color={colors.surface} />
            </Pressable>
            <View style={styles.docModalContent}>
              <FileText size={64} color={colors.primary} />
              <Text style={styles.docModalFilename}>{docModal.filename}</Text>
              <Text style={styles.docModalHint}>Download or share this document</Text>
              <Pressable
                style={styles.downloadButton}
                onPress={() => handleDownloadDoc(docModal.url, docModal.filename)}
                disabled={isDownloading}
              >
                {isDownloading ? (
                  <ActivityIndicator color={colors.surface} />
                ) : (
                  <>
                    <Download size={18} color={colors.surface} />
                    <Text style={styles.downloadButtonText}>Open / Share</Text>
                  </>
                )}
              </Pressable>
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: {
    backgroundColor: c.secondaryLight,
  },
  mainArea: {
    width: SCREEN_WIDTH,

    backgroundColor: c.secondaryLight,
  },
  empty: {
    width: SCREEN_WIDTH,
    height: 240,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.secondaryLight,
    gap: spacing[2],
  },
  emptyText: { fontSize: typography.bodySm, color: c.textSecondary },
  docPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[2],
    backgroundColor: c.surface,
  },
  docFilename: {
    fontSize: typography.bodySm,
    color: c.text,
    fontWeight: "600",
    paddingHorizontal: spacing[4],
    textAlign: "center",
  },
  docBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    backgroundColor: c.primary,
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: radius.pill,
  },
  docBadgeText: { fontSize: typography.metadata, color: c.surface, fontWeight: "600" },
  docModal: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.95)",
    alignItems: "center",
    justifyContent: "center",
  },
  docModalClose: {
    position: "absolute",
    top: 50,
    right: spacing[4],
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  docModalContent: {
    alignItems: "center",
    gap: spacing[3],
    padding: spacing[6],
  },
  docModalFilename: {
    fontSize: typography.cardHeading,
    fontWeight: "700",
    color: c.surface,
    textAlign: "center",
  },
  docModalHint: {
    fontSize: typography.bodySm,
    color: "rgba(255,255,255,0.7)",
  },
  downloadButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[3],
    backgroundColor: c.primary,
    borderRadius: radius.pill,
    marginTop: spacing[2],
  },
  downloadButtonText: {
    fontSize: typography.body,
    color: c.surface,
    fontWeight: "700",
  },
});