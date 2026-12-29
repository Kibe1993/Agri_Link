import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import type { NotificationType } from "@/types/notification.types";

type PushTicket = {
  status: "ok" | "error";
  message?: string;
  details?: { error?: string };
};

type ExpoPushResponse = {
  data?: PushTicket[];
  errors?: { code: string; message: string }[];
};

type SendPushInput = {
  profileId: string;
  title: string;
  body: string;
  data?: { relatedEntityId?: string; type: NotificationType };
};

/**
 * Send a push notification via Expo Push API.
 * Token is read from profile.notification_preferences.expo_push_token.
 * No-ops if no token is registered or push_notifications_enabled is false.
 */
export async function sendPushNotification(input: SendPushInput): Promise<void> {
  const supabase = await getSupabaseServiceRole();

  const { data: profile } = await supabase
    .from("profile")
    .select("notification_preferences")
    .eq("id", input.profileId)
    .maybeSingle();

  const prefs = (profile as { notification_preferences?: Record<string, unknown> } | null)?.notification_preferences;
  if (!prefs) return;

  const token = prefs.expo_push_token;
  if (typeof token !== "string" || token.length === 0) return;

  if (prefs.push_notifications_enabled === false) return;

  // Expo push tokens must start with ExponentPushToken
  if (!token.startsWith("ExponentPushToken")) return;

  const payload = {
    to: token,
    title: input.title,
    body: input.body,
    data: input.data ?? {},
    sound: "default",
    priority: "high",
  };

  const response = await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Expo Push API returned ${response.status}: ${response.statusText}`);
  }

  const result = (await response.json()) as ExpoPushResponse;

  // Check for ticket-level errors
  if (result.data && Array.isArray(result.data)) {
    for (const ticket of result.data) {
      if (ticket.status === "error") {
        throw new Error(
          `Expo Push ticket error: ${ticket.message ?? "Unknown"} — ${ticket.details?.error ?? ""}`,
        );
      }
    }
  }

  if (result.errors && result.errors.length > 0) {
    throw new Error(`Expo Push API errors: ${result.errors.map((e) => e.message).join(", ")}`);
  }
}