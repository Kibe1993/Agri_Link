import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import type { Notification, NotificationType } from "@/types/notification.types";
import type { Database } from "@/types/database.types";
import type { Session } from "@/types/auth.types";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";
import { sendEmailNotification } from "@/services/email.service";
import { sendPushNotification } from "@/services/push-notification.service";

type NotificationInsert = Database["public"]["Tables"]["notification"]["Insert"];

/** Map notification_type enum → notification_preferences JSON key */
const PREF_KEY_MAP: Record<NotificationType, string> = {
  listing_submitted: "listing_submitted",
  payment_confirmed: "payment_confirmed",
  moderation_approved: "moderation_approved",
  moderation_rejected: "moderation_rejected",
  corrections_requested: "corrections_requested",
  listing_expiry: "listing_expiry",
  renewal: "renewal",
  account_event: "account_event",
  saved_search_match: "saved_search_match",
  comment_received: "comment_received",
  reply_received: "reply_received",
  comment_moderation: "comment_moderation",
};

export async function createNotification(input: {
  profileId: string;
  title: string;
  message: string;
  type: NotificationType;
  relatedEntityId?: string;
}): Promise<void> {
  const supabase = await getSupabaseServiceRole();

  // Fetch the user's notification preferences to respect opt-outs
  const { data: profile } = await supabase
    .from("profile")
    .select("notification_preferences")
    .eq("id", input.profileId)
    .maybeSingle();

  const prefs = (profile as { notification_preferences?: Record<string, boolean> } | null)?.notification_preferences ?? {};
  const prefKey = PREF_KEY_MAP[input.type];

  // If the user has explicitly disabled this notification type, skip entirely
  if (prefKey && prefs[prefKey] === false) return;

  const insertValue: NotificationInsert = {
    profile_id: input.profileId,
    title: input.title,
    message: input.message,
    notification_type: input.type,
    related_entity_id: input.relatedEntityId ?? null,
  };
  const { error } = await supabase.from("notification").insert(insertValue);
  if (error) throw new Error(`Failed to create notification: ${error.message}`);

  // Send email if enabled (default: true)
  if (prefs.email !== false) {
    try {
      await sendEmailNotification(input);
    } catch {
      // Email failure is logged but does not block in-app notification.
    }
  }

  // Send push notification if enabled (default: true)
  if (prefs.push_notifications !== false) {
    try {
      await sendPushNotification({
        profileId: input.profileId,
        title: input.title,
        body: input.message,
        data: input.relatedEntityId
          ? { relatedEntityId: input.relatedEntityId, type: input.type }
          : { type: input.type },
      });
    } catch {
      // Push failure is logged but does not block in-app notification.
    }
  }
}

export async function getNotifications(session: Session, page = 1, pageSize = 50): Promise<Notification[]> {
  if (!session.profile) return [];
  const supabase = await getSupabaseAuthenticated();
  const offset = (page - 1) * pageSize;
  const { data } = await supabase
    .from("notification")
    .select("*")
    .eq("profile_id", session.profile.id)
    .order("created_at", { ascending: false })
    .range(offset, offset + pageSize - 1);
  return (data as Notification[] | null) ?? [];
}

export async function getUnreadNotificationCount(session: Session): Promise<number> {
  if (!session.profile) return 0;
  const supabase = await getSupabaseAuthenticated();
  const { count } = await supabase
    .from("notification")
    .select("*", { count: "exact", head: true })
    .eq("profile_id", session.profile.id)
    .eq("is_read", false);
  return count ?? 0;
}

export async function markNotificationRead(session: Session, notificationId: string): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseAuthenticated();
  const { error } = await supabase
    .from("notification")
    .update({ is_read: true })
    .eq("id", notificationId)
    .eq("profile_id", session.profile.id);
  if (error) throw new Error(`Failed to mark notification read: ${error.message}`);
}

export async function markAllNotificationsRead(session: Session): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseAuthenticated();
  const { error } = await supabase
    .from("notification")
    .update({ is_read: true })
    .eq("profile_id", session.profile.id)
    .eq("is_read", false);
  if (error) throw new Error(`Failed to mark notifications read: ${error.message}`);
}

export async function deleteNotification(session: Session, notificationId: string): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseAuthenticated();

  const { data: existing } = await supabase
    .from("notification")
    .select("profile_id")
    .eq("id", notificationId)
    .maybeSingle();
  if (!existing) throw new NotFoundError("Notification not found");
  if ((existing as { profile_id: string }).profile_id !== session.profile.id) {
    throw new AuthorizationError("You do not own this notification", 403);
  }

  const { error } = await supabase.from("notification").delete().eq("id", notificationId);
  if (error) throw new Error(`Failed to delete notification: ${error.message}`);
}