import {
  StyleSheet,
  View,
  Text,
  Pressable,
  ActivityIndicator,
  Image,
  type ViewStyle,
} from "react-native";
import { useState, useCallback, useRef, useMemo } from "react";
import { Play, Pause, Maximize, Minimize } from "lucide-react-native";
import { spacing, typography, radius, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { getGalleryImageUrl, getThumbnailUrl } from "@/lib/cloudinary/transforms";

// Lazy-load expo-video (native module — requires dev build rebuild)
let VideoView: typeof import("expo-video").VideoView | null = null;
let useVideoPlayer: typeof import("expo-video").useVideoPlayer | null = null;
type VideoPlayer = import("expo-video").VideoPlayer;
type VideoViewRef = import("expo-video").VideoView;
try {
  const video = require("expo-video");
  VideoView = video.VideoView;
  useVideoPlayer = video.useVideoPlayer;
} catch {
  VideoView = null;
  useVideoPlayer = null;
}

// Lazy-load useEventListener from expo
let useEventListener: typeof import("expo").useEventListener | null = null;
try {
  useEventListener = require("expo").useEventListener;
} catch {
  useEventListener = null;
}

// Lazy-load expo-image
let ExpoImage: typeof import("expo-image").Image | null = null;
try { ExpoImage = require("expo-image").Image; } catch { ExpoImage = null; }

type Props = {
  url: string;
  thumbnailUrl?: string | null;
  alt?: string;
  style?: ViewStyle;
};

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/**
 * Facebook-style inline video player using expo-video with custom controls.
 *
 * Features:
 * - Play/pause toggle (center overlay + bottom bar)
 * - Seek bar with progress fill and tap-to-seek
 * - Current time / duration display
 * - Fullscreen toggle (native controls in fullscreen — expo-video limitation)
 * - Poster image (thumbnail) shown until first frame renders
 * - Auto-pause on end, reset to start
 *
 * Note: expo-video forces nativeControls in fullscreen.  Custom controls are
 * only used in the inline (non-fullscreen) view.
 */
export function ListingVideoPlayer({ url, thumbnailUrl, alt, style }: Props) {
  // Fallback when native modules aren't available
  if (!useVideoPlayer || !VideoView || !useEventListener) {
    return (
      <VideoFallback
        thumbnailUrl={thumbnailUrl}
        alt={alt}
        style={style}
      />
    );
  }

  return (
    <ListingVideoPlayerInner
      url={url}
      thumbnailUrl={thumbnailUrl}
      alt={alt}
      style={style}
    />
  );
}

/** Fallback shown when expo-video native module is not available. */
function VideoFallback({ thumbnailUrl, alt, style }: Omit<Props, "url">) {
  const colors = useColors();
  const styles = createStyles(colors);
  const posterUrl = useMemo(
    () => (thumbnailUrl ? getThumbnailUrl(thumbnailUrl) ?? thumbnailUrl : null),
    [thumbnailUrl],
  );

  return (
    <View style={[styles.container, style]}>
      {posterUrl ? (
        ExpoImage ? (
          <ExpoImage source={posterUrl} style={styles.video} contentFit="cover" />
        ) : (
          <Image source={{ uri: posterUrl }} style={styles.video} resizeMode="cover" />
        )
      ) : (
        <View style={[styles.video, styles.placeholder]}>
          <Play size={48} color={colors.surface} />
        </View>
      )}
      <View style={styles.overlay}>
        <Text style={styles.fallbackText}>
          Video playback requires a native app rebuild.
        </Text>
      </View>
    </View>
  );
}

/** Inner component that always calls hooks unconditionally. */
function ListingVideoPlayerInner({ url, thumbnailUrl, alt, style }: Props) {
  const colors = useColors();
  const styles = createStyles(colors);
  const viewRef = useRef<VideoViewRef>(null);
  // Assert non-null — parent only renders this component when native modules are available
  const VView = VideoView as NonNullable<typeof VideoView>;
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [firstFrameRendered, setFirstFrameRendered] = useState(false);
  const [playerStatus, setPlayerStatus] = useState<string>("idle");

  const posterUrl = useMemo(
    () => (thumbnailUrl ? getThumbnailUrl(thumbnailUrl) ?? thumbnailUrl : null),
    [thumbnailUrl],
  );
  const galleryUrl = useMemo(
    () => getGalleryImageUrl(url) ?? url,
    [url],
  );

  // useVideoPlayer is guaranteed non-null here (checked by parent)
  const player = useVideoPlayer!(galleryUrl, (p: VideoPlayer) => {
    p.loop = false;
    p.timeUpdateEventInterval = 0.25;
  });

  useEventListener!(player, "playingChange", ({ isPlaying: playing }: { isPlaying: boolean }) => {
    setIsPlaying(playing);
  });

  useEventListener!(player, "timeUpdate", ({ currentTime: t }: { currentTime: number }) => {
    setCurrentTime(t);
  });

  useEventListener!(
    player,
    "sourceLoad",
    ({ duration: d }: { duration: number }) => {
      setDuration(d);
    },
  );

  useEventListener!(player, "playToEnd", () => {
    player.replay();
    player.pause();
    setCurrentTime(0);
    setIsPlaying(false);
  });

  useEventListener!(
    player,
    "statusChange",
    ({ status: s }: { status: string }) => {
      setPlayerStatus(s);
    },
  );

  const togglePlayPause = useCallback(() => {
    if (player.playing) player.pause();
    else player.play();
  }, [player]);

  const handleSeek = useCallback(
    (fraction: number) => {
      if (duration > 0) {
        player.currentTime = Math.max(0, Math.min(fraction, 1)) * duration;
      }
    },
    [player, duration],
  );

  const toggleFullscreen = useCallback(() => {
    if (isFullscreen) viewRef.current?.exitFullscreen();
    else viewRef.current?.enterFullscreen();
  }, [isFullscreen]);

  const toggleControls = useCallback(() => {
    setShowControls((prev) => !prev);
  }, []);

  const progress = duration > 0 ? currentTime / duration : 0;
  const isLoading = playerStatus === "loading" || playerStatus === "idle";

  return (
    <View style={[styles.container, style]}>
      <Pressable onPress={toggleControls} style={styles.videoArea}>
        <VView
          ref={viewRef}
          player={player}
          style={styles.video}
          contentFit="contain"
          nativeControls={isFullscreen}
          fullscreenOptions={{ enable: true, orientation: "default", autoExitOnRotate: true }}
          onFullscreenEnter={() => setIsFullscreen(true)}
          onFullscreenExit={() => setIsFullscreen(false)}
          onFirstFrameRender={() => setFirstFrameRendered(true)}
          allowsPictureInPicture
        />

        {!firstFrameRendered && posterUrl ? (
          <View style={styles.posterOverlay}>
            {ExpoImage ? (
              <ExpoImage source={posterUrl} style={styles.video} contentFit="cover" />
            ) : (
              <Image source={{ uri: posterUrl }} style={styles.video} resizeMode="cover" />
            )}
          </View>
        ) : null}

        {isLoading && firstFrameRendered ? (
          <View style={styles.centerOverlay}>
            <ActivityIndicator size="large" color={colors.surface} />
          </View>
        ) : null}

        {!isFullscreen && showControls && !isPlaying && !isLoading ? (
          <Pressable style={styles.centerPlayButton} onPress={togglePlayPause} hitSlop={8}>
            <Play size={36} color={colors.surface} fill={colors.surface} />
          </Pressable>
        ) : null}

        {!isFullscreen && showControls ? (
          <View style={styles.controlsBar}>
            <Pressable onPress={togglePlayPause} hitSlop={8}>
              {isPlaying ? (
                <Pause size={18} color={colors.surface} />
              ) : (
                <Play size={18} color={colors.surface} />
              )}
            </Pressable>

            <Text style={styles.timeText}>{formatTime(currentTime)}</Text>

            <Pressable
              style={styles.seekTrack}
              onPress={(e) => {
                const trackWidth = e.nativeEvent.locationX;
                const fraction = trackWidth / 200;
                handleSeek(fraction);
              }}
            >
              <View style={styles.seekBackground} />
              <View style={[styles.seekFill, { width: `${progress * 100}%` }]} />
              <View style={[styles.seekKnob, { left: `${progress * 100}%` }]} />
            </Pressable>

            <Text style={styles.timeText}>{formatTime(duration)}</Text>

            <Pressable onPress={toggleFullscreen} hitSlop={8}>
              {isFullscreen ? (
                <Minimize size={18} color={colors.surface} />
              ) : (
                <Maximize size={18} color={colors.surface} />
              )}
            </Pressable>
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: {
    backgroundColor: "black",
    borderRadius: radius.md,
    overflow: "hidden",
  },
  videoArea: {
    width: "100%",
    aspectRatio: 16 / 9,
  },
  video: {
    width: "100%",
    height: "100%",
  },
  placeholder: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.secondaryLight,
  },
  overlay: {
    position: "absolute",
    top: 0, left: 0, right: 0, bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  fallbackText: {
    color: c.surface,
    fontSize: typography.bodySm,
    textAlign: "center",
    padding: spacing[4],
  },
  posterOverlay: {
    position: "absolute",
    top: 0, left: 0, right: 0, bottom: 0,
  },
  centerOverlay: {
    position: "absolute",
    top: 0, left: 0, right: 0, bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  centerPlayButton: {
    position: "absolute",
    alignSelf: "center",
    top: "40%",
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  controlsBar: {
    position: "absolute",
    bottom: 0, left: 0, right: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  timeText: {
    color: c.surface,
    fontSize: typography.metadata,
    fontWeight: "500",
    minWidth: 36,
    textAlign: "center",
  },
  seekTrack: {
    flex: 1,
    height: 30,
    justifyContent: "center",
    position: "relative",
  },
  seekBackground: {
    position: "absolute",
    left: 0, right: 0,
    height: 3,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.3)",
  },
  seekFill: {
    height: 3,
    borderRadius: 2,
    backgroundColor: c.primary,
  },
  seekKnob: {
    position: "absolute",
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: c.surface,
    marginLeft: -6,
    top: "50%",
    marginTop: -6,
  },
});