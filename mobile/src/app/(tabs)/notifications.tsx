import { StyleSheet, View, Text, Pressable, FlatList, RefreshControl } from "react-native";
import { useCallback, useEffect } from "react";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { spacing, typography, radius, layout, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { Bell, CheckCheck, Circle, LogIn } from "lucide-react-native";
import {
  useNotifications,
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
  useUnreadNotificationCount,
} from "@/lib/query/hooks/use-notifications";
import { registerForPushNotifications } from "@/lib/device/push-registrar";
import { useDeepLinkHandler } from "@/lib/device/deep-linking";
import { useSessionRestore } from "@/lib/clerk/use-session-restore";
import { LoadingState, EmptyState, ErrorState } from "@/components/primitives/states";
import { Button } from "@/components/primitives/button";
import type { Notification, NotificationType } from "@/types/notification.types";

const createTypeIconColor = (c: ColorTokens): Partial<Record<NotificationType, string>> => ({
  moderation_approved: c.success,
  moderation_rejected: c.error,
  corrections_requested: c.warning,
  payment_confirmed: c.success,
  listing_expiry: c.warning,
  comment_received: c.secondary,
  reply_received: c.secondary,
});

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  const now = Date.now();
  const diffMs = now - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString("en-KE", { month: "short", day: "numeric" });
}

export default function NotificationsScreen() {
  const colors = useColors();
  const styles = createStyles(colors);
  const typeIconColor = createTypeIconColor(colors);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const dockPadding = insets.bottom + layout.bottomNavHeight + 28;
  const session = useSessionRestore();

  const { data: notificationsData, isLoading, isError, error, refetch, isFetching } = useNotifications();
  const { data: unreadCountData } = useUnreadNotificationCount();
  const markReadMutation = useMarkNotificationRead();
  const markAllReadMutation = useMarkAllNotificationsRead();
  const { handleDeepLink } = useDeepLinkHandler();

  useEffect(() => {
    if (session.state === "authenticated") {
      registerForPushNotifications().catch(() => {});
    }
  }, [session.state]);

  const handleNotificationPress = useCallback(
    (notification: Notification) => {
      if (!notification.is_read) {
        markReadMutation.mutate(notification.id);
      }
      if (notification.related_entity_id) {
        const target = inferDeepLink(notification.notification_type, notification.related_entity_id);
        if (target) {
          try {
            handleDeepLink(target);
          } catch (err) {
            // Defensive: swallow navigation errors so the notification is still marked read
            console.error("notification.deepLink.failed", {
              notificationId: notification.id,
              target,
              error: err instanceof Error ? err.message : String(err),
            });
          }
        }
      }
    },
    [markReadMutation, handleDeepLink],
  );

  const handleMarkAllRead = useCallback(() => {
    markAllReadMutation.mutate();
  }, [markAllReadMutation]);

  const renderItem = useCallback(
    ({ item }: { item: Notification }) => {
      const accentColor = typeIconColor[item.notification_type] ?? colors.secondary;
      return (
        <Pressable
          style={[styles.item, !item.is_read && styles.itemUnread]}
          onPress={() => handleNotificationPress(item)}
        >
          <View style={styles.itemHeader}>
            <View style={[styles.iconBadge, { backgroundColor: accentColor }]}>
              <Bell size={14} color={colors.surface} />
            </View>
            <Text style={styles.itemTitle} numberOfLines={1}>
              {item.title}
            </Text>
            {!item.is_read ? (
              <Circle size={8} color={colors.primary} fill={colors.primary} />
            ) : null}
          </View>
          <Text style={styles.itemMessage} numberOfLines={2}>
            {item.message}
          </Text>
          <Text style={styles.itemTimestamp}>{formatTimestamp(item.created_at)}</Text>
        </Pressable>
      );
    },
    [handleNotificationPress],
  );

  // SE-4: Auth gate — notifications require an authenticated session.
  if (session.state === "loading") {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Notifications</Text>
        </View>
        <LoadingState label="Loading..." />
      </View>
    );
  }

  if (session.state === "unauthenticated") {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Notifications</Text>
        </View>
        <View style={styles.authGate}>
          <LogIn size={40} color={colors.textSecondary} />
          <Text style={styles.authGateTitle}>Sign in to see notifications</Text>
          <Text style={styles.authGateText}>
            You need an account to receive and view notifications.
          </Text>
          <Button
            label="Sign in"
            onPress={() => router.push("/(auth)/sign-in")}
            fullWidth
          />
        </View>
      </View>
    );
  }

  const notifications = notificationsData?.items ?? [];
  const unreadCount = unreadCountData?.count ?? 0;

  if (isLoading) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Notifications</Text>
        </View>
        <LoadingState label="Loading notifications..." />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Notifications</Text>
        </View>
        <ErrorState
          title="Failed to load"
          message={error?.message}
          onRetry={() => refetch()}
        />
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Notifications</Text>
        {unreadCount > 0 ? (
          <Pressable style={styles.markAllButton} onPress={handleMarkAllRead}>
            <CheckCheck size={16} color={colors.primary} />
            <Text style={styles.markAllText}>Mark all read</Text>
          </Pressable>
        ) : null}
      </View>

      {notifications.length === 0 ? (
        <EmptyState title="No notifications" message="You're all caught up" />
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={[styles.listContent, { paddingBottom: dockPadding }]}
          refreshControl={
            <RefreshControl
              refreshing={isFetching}
              onRefresh={() => { void refetch(); }}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
        />
      )}
    </View>
  );
}

function inferDeepLink(type: NotificationType, entityId: string): string | null {
  switch (type) {
    case "listing_submitted":
    case "moderation_approved":
    case "moderation_rejected":
    case "corrections_requested":
    case "listing_expiry":
    case "renewal":
      return `agrilink://listing/${entityId}`;
    case "comment_received":
    case "reply_received":
    case "comment_moderation":
      return `agrilink://listing/${entityId}`;
    case "saved_search_match":
      return `agrilink://listing/${entityId}`;
    default:
      return null;
  }
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.ivory },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing[4],
    backgroundColor: c.surface,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  headerTitle: { fontSize: typography.cardHeading, fontWeight: "700", color: c.text },
  markAllButton: { flexDirection: "row", alignItems: "center", gap: spacing[1] },
  markAllText: { fontSize: typography.bodySm, color: c.primary, fontWeight: "600" },
  listContent: { padding: spacing[3], gap: spacing[2] },
  item: {
    padding: spacing[3],
    backgroundColor: c.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
    gap: spacing[1],
  },
  itemUnread: {
    borderColor: c.primary,
    backgroundColor: c.primary10,
  },
  itemHeader: { flexDirection: "row", alignItems: "center", gap: spacing[2] },
  iconBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  itemTitle: { flex: 1, fontSize: typography.body, fontWeight: "600", color: c.text },
  itemMessage: { fontSize: typography.bodySm, color: c.textSecondary, lineHeight: typography.bodySm * typography.lineHeightRelaxed },
  itemTimestamp: { fontSize: typography.metadata, color: c.textSecondary },
  authGate: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[3],
    padding: spacing[6],
  },
  authGateTitle: {
    fontSize: typography.cardHeading,
    fontWeight: "700",
    color: c.text,
  },
  authGateText: {
    fontSize: typography.bodySm,
    color: c.textSecondary,
    textAlign: "center",
  },
});