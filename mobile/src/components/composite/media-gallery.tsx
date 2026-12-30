import { StyleSheet, View, Text, Pressable, ScrollView, Dimensions, Modal, ActivityIndicator, Image, Alert } from "react-native";
import { useState, useCallback, useRef, type ComponentRef } from "react";
import { spacing, typography, radius, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { ImageIcon, ChevronLeft, ChevronRight, X, Play, FileText, Download, ChevronDown } from "lucide-react-native";
import { getGalleryImageUrl, getThumbnailUrl } from "@/lib/cloudinary/transforms";

// Lazy-load native modules (require dev build rebuild)
let ExpoImage: typeof import("expo-image").Image | null = null;
try { ExpoImage = require("expo-image").Image; } catch { ExpoImage = null; }

let VideoView: typeof import("expo-video").VideoView | null = null;
let useVideoPlayer: typeof import("expo-video").useVideoPlayer | null = null;
type VideoPlayer = import("expo-video").VideoPlayer;
try {
  const video = require("expo-video");
  VideoView = video.VideoView;
  useVideoPlayer = video.useVideoPlayer;
} catch {
  VideoView = null;
  useVideoPlayer = null;
}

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

export type MediaItemType = "image" | "video" | "document";

export type MediaItem = {
  id: string;
  url: string;
  thumbnailUrl?: string | null;
  alt?: string;
  mediaType?: MediaItemType;
  filename?: string;
};

interface MediaGalleryProps {
  items: MediaItem[];
  listingTitle: string;
}

const SCREEN_WIDTH = Dimensions.get("window").width;
type ScrollViewInstance = ComponentRef<typeof ScrollView>;

export function MediaGallery({ items, listingTitle }: MediaGalleryProps) {
  const colors = useColors();
  const styles = createStyles(colors);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [videoModalUrl, setVideoModalUrl] = useState<string | null>(null);
  const [docModal, setDocModal] = useState<{ url: string; filename: string } | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  const handleScroll = useCallback((event: { nativeEvent: { contentOffset: { x: number } } }) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    setActiveIndex(index);
  }, []);

  const goToIndex = useCallback((index: number) => {
    const clamped = Math.max(0, Math.min(index, items.length - 1));
    scrollRef.current?.scrollTo({ x: clamped * SCREEN_WIDTH, animated: true });
  }, [items.length]);

  const handleItemPress = useCallback((item: MediaItem) => {
    const type = item.mediaType ?? "image";
    if (type === "video") {
      setVideoModalUrl(item.url);
    } else if (type === "document") {
      setDocModal({ url: item.url, filename: item.filename ?? "document" });
    } else {
      setLightboxIndex(activeIndex);
    }
  }, [activeIndex]);

  const handleDownloadDoc = useCallback(async (url: string, filename: string) => {
    if (!FSPaths || !FSFile || !Sharing) {
      Alert.alert("Not available", "Document sharing requires a native app rebuild.");
      return;
    }
    setIsDownloading(true);
    try {
      // SDK 58 API: File.downloadFileAsync(url, destinationDirectory, options) → File
      const downloadedFile = await FSFile.downloadFileAsync(url, FSPaths.cache, { idempotent: true });
      await Sharing.shareAsync(downloadedFile.uri, {
        dialogTitle: filename,
      });
    } catch {
      // ignore sharing errors
    } finally {
      setIsDownloading(false);
      setDocModal(null);
    }
  }, []);

  if (items.length === 0) {
    return (
      <View style={styles.empty}>
        <ImageIcon size={48} color={colors.textSecondary} />
        <Text style={styles.emptyText}>No media</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        style={styles.scroll}
      >
        {items.map((item) => {
          const type = item.mediaType ?? "image";
          const displayUrl = type === "image"
            ? (getGalleryImageUrl(item.url) ?? item.url)
            : (item.thumbnailUrl ? getThumbnailUrl(item.thumbnailUrl) ?? item.thumbnailUrl : null);

          return (
            <View key={item.id} style={styles.slide}>
              {type === "image" ? (
                ExpoImage ? (
                  <ExpoImage
                    source={displayUrl ?? item.url}
                    style={styles.image}
                    contentFit="cover"
                    transition={200}
                    accessible
                    accessibilityLabel={item.alt ?? listingTitle}
                  />
                ) : (
                  <Image
                    source={{ uri: displayUrl ?? item.url }}
                    style={styles.image}
                    resizeMode="cover"
                    accessibilityLabel={item.alt ?? listingTitle}
                  />
                )
              ) : type === "video" ? (
                <Pressable style={styles.slide} onPress={() => handleItemPress(item)}>
                  {displayUrl ? (
                    ExpoImage ? (
                      <ExpoImage
                        source={displayUrl}
                        style={styles.image}
                        contentFit="cover"
                        transition={200}
                      />
                    ) : (
                      <Image
                        source={{ uri: displayUrl }}
                        style={styles.image}
                        resizeMode="cover"
                      />
                    )
                  ) : (
                    <View style={[styles.image, styles.mediaPlaceholder]}>
                      <Play size={48} color={colors.surface} />
                    </View>
                  )}
                  <View style={styles.playOverlay}>
                    <Play size={36} color={colors.surface} fill="rgba(0,0,0,0.5)" />
                  </View>
                </Pressable>
              ) : (
                <Pressable style={styles.slide} onPress={() => handleItemPress(item)}>
                  <View style={[styles.image, styles.docPlaceholder]}>
                    <FileText size={48} color={colors.primary} />
                    <Text style={styles.docFilename} numberOfLines={2}>
                      {item.filename ?? "Document"}
                    </Text>
                    <View style={styles.docBadge}>
                      <Download size={12} color={colors.surface} />
                      <Text style={styles.docBadgeText}>Tap to view</Text>
                    </View>
                  </View>
                </Pressable>
              )}
            </View>
          );
        })}
      </ScrollView>

      {items.length > 1 ? (
        <>
          {activeIndex > 0 ? (
            <Pressable
              style={[styles.navButton, styles.navLeft]}
              onPress={() => goToIndex(activeIndex - 1)}
              hitSlop={8}
            >
              <ChevronLeft size={24} color={colors.surface} />
            </Pressable>
          ) : null}
          {activeIndex < items.length - 1 ? (
            <Pressable
              style={[styles.navButton, styles.navRight]}
              onPress={() => goToIndex(activeIndex + 1)}
              hitSlop={8}
            >
              <ChevronRight size={24} color={colors.surface} />
            </Pressable>
          ) : null}
          <View style={styles.indicatorRow}>
            {items.map((item, i) => (
              <View
                key={item.id}
                style={[styles.indicator, i === activeIndex && styles.indicatorActive]}
              />
            ))}
          </View>
          <View style={styles.counterBadge}>
            <Text style={styles.counterText}>
              {activeIndex + 1} / {items.length}
            </Text>
          </View>
        </>
      ) : null}

      {/* IO-3: Lightbox for fullscreen image viewing */}
      {lightboxIndex !== null && items[lightboxIndex] ? (
        <Modal visible transparent animationType="fade" onRequestClose={() => setLightboxIndex(null)}>
          <View style={styles.lightbox}>
            <Pressable style={styles.lightboxClose} onPress={() => setLightboxIndex(null)} hitSlop={12}>
              <X size={28} color={colors.surface} />
            </Pressable>
            {ExpoImage ? (
              <ExpoImage
                source={items[lightboxIndex].url}
                style={styles.lightboxImage}
                contentFit="contain"
                transition={200}
              />
            ) : (
              <Image
                source={{ uri: items[lightboxIndex].url }}
                style={styles.lightboxImage}
                resizeMode="contain"
              />
            )}
            {items.length > 1 ? (
              <>
                {lightboxIndex > 0 ? (
                  <Pressable
                    style={[styles.lightboxNav, styles.navLeft]}
                    onPress={() => setLightboxIndex(lightboxIndex - 1)}
                    hitSlop={8}
                  >
                    <ChevronLeft size={28} color={colors.surface} />
                  </Pressable>
                ) : null}
                {lightboxIndex < items.length - 1 ? (
                  <Pressable
                    style={[styles.lightboxNav, styles.navRight]}
                    onPress={() => setLightboxIndex(lightboxIndex + 1)}
                    hitSlop={8}
                  >
                    <ChevronRight size={28} color={colors.surface} />
                  </Pressable>
                ) : null}
              </>
            ) : null}
          </View>
        </Modal>
      ) : null}

      {/* IO-4: Video player modal */}
      {videoModalUrl ? (
        <Modal visible transparent animationType="fade" onRequestClose={() => setVideoModalUrl(null)}>
          <VideoPlayerModal url={videoModalUrl} onClose={() => setVideoModalUrl(null)} />
        </Modal>
      ) : null}

      {/* IO-5: Document viewer modal */}
      {docModal ? (
        <Modal visible transparent animationType="fade" onRequestClose={() => setDocModal(null)}>
          <View style={styles.docModal}>
            <Pressable style={styles.lightboxClose} onPress={() => setDocModal(null)} hitSlop={12}>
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

/** IO-4: Video player using expo-video */
function VideoPlayerModal({ url, onClose }: { url: string; onClose: () => void }) {
  const colors = useColors();
  const styles = createStyles(colors);
  if (!useVideoPlayer || !VideoView) {
    return (
      <View style={styles.videoModal}>
        <Pressable style={styles.lightboxClose} onPress={onClose} hitSlop={12}>
          <X size={28} color={colors.surface} />
        </Pressable>
        <View style={styles.mediaPlaceholder}>
          <Text style={{ color: colors.surface, fontSize: typography.body }}>
            Video playback requires a native app rebuild.
          </Text>
        </View>
      </View>
    );
  }

  const player = useVideoPlayer(url, (p: VideoPlayer) => {
    p.loop = false;
    p.play();
  });

  return (
    <View style={styles.videoModal}>
      <Pressable style={styles.lightboxClose} onPress={onClose} hitSlop={12}>
        <X size={28} color={colors.surface} />
      </Pressable>
      <VideoView
        player={player}
        style={styles.videoView}
        contentFit="contain"
        nativeControls
        fullscreenOptions={{ enable: true }}
        allowsPictureInPicture
      />
    </View>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH * 0.75,
    backgroundColor: c.secondaryLight,
  },
  scroll: { flex: 1 },
  slide: { width: SCREEN_WIDTH, height: SCREEN_WIDTH * 0.75 },
  image: { width: SCREEN_WIDTH, height: SCREEN_WIDTH * 0.75 },
  empty: {
    width: SCREEN_WIDTH,
    height: 240,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.secondaryLight,
    gap: spacing[2],
  },
  emptyText: { fontSize: typography.bodySm, color: c.textSecondary },
  navButton: {
    position: "absolute",
    top: "50%",
    marginTop: -22,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(0,0,0,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  navLeft: { left: spacing[2] },
  navRight: { right: spacing[2] },
  indicatorRow: {
    position: "absolute",
    bottom: spacing[3],
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: spacing[1],
  },
  indicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.5)",
  },
  indicatorActive: { backgroundColor: c.surface, width: 18 },
  counterBadge: {
    position: "absolute",
    top: spacing[2],
    right: spacing[2],
    backgroundColor: "rgba(0,0,0,0.5)",
    borderRadius: radius.pill,
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
  },
  counterText: { fontSize: typography.metadata, color: c.surface, fontWeight: "600" },
  playOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  mediaPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.secondaryLight,
  },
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
  // Lightbox styles
  lightbox: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.95)",
    alignItems: "center",
    justifyContent: "center",
  },
  lightboxImage: { width: SCREEN_WIDTH, height: SCREEN_WIDTH * 1.5 },
  lightboxClose: {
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
  lightboxNav: {
    position: "absolute",
    top: "50%",
    marginTop: -22,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  // Video modal styles
  videoModal: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.95)",
    alignItems: "center",
    justifyContent: "center",
  },
  videoView: { width: SCREEN_WIDTH, height: SCREEN_WIDTH * 0.5625 },
  // Document modal styles
  docModal: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.95)",
    alignItems: "center",
    justifyContent: "center",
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