import { StyleSheet, View, Text, Pressable, Alert, Share } from "react-native";
import { useState, useCallback } from "react";
import { spacing, typography, radius, layout, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { Heart, Share2, Flag, LogIn } from "lucide-react-native";
import { Link, useRouter } from "expo-router";
import { useToggleFavorite, useFavorites } from "@/lib/query/hooks/use-interactions";
import { useSessionRestore } from "@/lib/clerk/use-session-restore";
import { ReportModal } from "@/components/listing/report-modal";

interface DetailActionsProps {
  listingId: string;
  listingTitle: string;
  publicUrl?: string;
}

export function DetailActions({ listingId, listingTitle, publicUrl }: DetailActionsProps) {
  const colors = useColors();
  const styles = createStyles(colors);
  const router = useRouter();
  const session = useSessionRestore();
  const isSignedIn = session.state === "authenticated";
  const toggleFavorite = useToggleFavorite();
  const favoritesQuery = useFavorites();
  const [reportVisible, setReportVisible] = useState(false);

  const isFavorited = useCallback(
    () => {
      const favs = favoritesQuery.data;
      if (!favs || !Array.isArray(favs.items)) return false;
      return favs.items.some((f: { listing_id: string }) => f.listing_id === listingId);
    },
    [favoritesQuery.data, listingId],
  )();

  const handleSave = useCallback(() => {
    if (!isSignedIn) {
      router.push("/(auth)/sign-in");
      return;
    }
    toggleFavorite.mutate(listingId);
  }, [isSignedIn, router, toggleFavorite, listingId]);

  const handleShare = useCallback(async () => {
    const url = publicUrl ?? `https://agrilink.ke/listings/${listingId}`;
    try {
      await Share.share({
        message: `${listingTitle} — ${url}`,
        url: url,
        title: "Agrilink Kenya",
      });
    } catch {
      Alert.alert("Unable to share", "Sharing is not available on this device.");
    }
  }, [publicUrl, listingId, listingTitle]);

  const handleReport = useCallback(() => {
    if (!isSignedIn) {
      router.push("/(auth)/sign-in");
      return;
    }
    setReportVisible(true);
  }, [isSignedIn, router]);

  return (
    <View style={styles.container}>
      <Pressable
        style={[styles.action, isFavorited && styles.actionActive]}
        onPress={handleSave}
        disabled={toggleFavorite.isPending}
      >
        <Heart
          size={20}
          color={isFavorited ? colors.error : colors.primary}
          fill={isFavorited ? colors.error : "none"}
        />
        <Text style={[styles.actionText, isFavorited && styles.actionTextActive]}>
          {isFavorited ? "Saved" : "Save"}
        </Text>
      </Pressable>

      <Pressable style={styles.action} onPress={handleShare}>
        <Share2 size={20} color={colors.primary} />
        <Text style={styles.actionText}>Share</Text>
      </Pressable>

      {isSignedIn ? (
        <Pressable style={styles.action} onPress={handleReport}>
          <Flag size={20} color={colors.primary} />
          <Text style={styles.actionText}>Report</Text>
        </Pressable>
      ) : (
        <Link href="/(auth)/sign-in" asChild>
          <Pressable style={styles.action}>
            <LogIn size={20} color={colors.primary} />
            <Text style={styles.actionText}>Sign in</Text>
          </Pressable>
        </Link>
      )}

      <ReportModal
        listingId={listingId}
        visible={reportVisible}
        onClose={() => setReportVisible(false)}
      />
    </View>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: spacing[3],
    borderTopWidth: 1,
    borderTopColor: c.border,
    backgroundColor: c.surface,
  },
  action: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
    borderRadius: radius.md,
    minHeight: layout.touchTargetMin,
  },
  actionActive: { backgroundColor: c.secondaryLight },
  actionText: { fontSize: typography.bodySm, color: c.primary, fontWeight: "500" },
  actionTextActive: { color: c.error, fontWeight: "600" },
});