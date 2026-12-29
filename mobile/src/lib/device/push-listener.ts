import * as Notifications from "expo-notifications";
import { useEffect } from "react";
import { useRouter } from "expo-router";
import { Platform } from "react-native";

type NotificationData = {
  relatedEntityId?: string;
  type?: string;
};

/**
 * Set up the Android notification channel (required for Android 8+).
 * Safe to call on iOS — no-ops.
 */
async function setupAndroidChannel(): Promise<void> {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync("default", {
    name: "Default",
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#FF231F7C",
  });
}

/**
 * Resolve a notification tap to a route.
 * Maps the notification type + relatedEntityId to an in-app screen.
 */
function resolveNotificationRoute(data: NotificationData): string | null {
  if (!data?.type) return null;

  switch (data.type) {
    case "listing_submitted":
    case "moderation_approved":
    case "moderation_rejected":
    case "corrections_requested":
    case "listing_expiry":
    case "renewal":
    case "payment_confirmed":
      if (data.relatedEntityId) return `/listing/${data.relatedEntityId}`;
      return "/(tabs)/notifications";

    case "saved_search_match":
      if (data.relatedEntityId) return `/listing/${data.relatedEntityId}`;
      return "/(tabs)/notifications";

    case "comment_received":
    case "reply_received":
    case "comment_moderation":
      if (data.relatedEntityId) return `/listing/${data.relatedEntityId}`;
      return "/(tabs)/notifications";

    case "account_event":
      return "/(tabs)/notifications";

    default:
      return "/(tabs)/notifications";
  }
}

/**
 * Hook that sets up push notification listeners:
 * - Android notification channel
 * - Foreground notification received listener
 * - Notification tap (response) listener → navigates to relevant screen
 *
 * Should be mounted once at the root layout level.
 */
export function usePushNotificationListener(): void {
  const router = useRouter();

  useEffect(() => {
    setupAndroidChannel();

    // Foreground: show the notification banner (expo-notifications handles this
    // automatically on Android, but on iOS we need to set the presentation).
    const receivedSubscription = Notifications.addNotificationReceivedListener((notification) => {
      // On iOS, the notification is not shown by default when the app is foregrounded.
      // expo-notifications handles the display on Android via the channel.
      void notification;
    });

    // Notification tap: navigate to the relevant screen.
    const responseSubscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = (response.notification.request.content.data ?? {}) as NotificationData;
      const route = resolveNotificationRoute(data);
      if (route) {
        router.push(route as never);
      }
    });

    return () => {
      receivedSubscription.remove();
      responseSubscription.remove();
    };
  }, [router]);
}