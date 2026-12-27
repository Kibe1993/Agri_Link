import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import type { Notification, NotificationType } from "@/types/notification.types";
import type { Database } from "@/types/database.types";
import type { Session } from "@/types/auth.types";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";
import { sendEmailNotification } from "@/services/email.service";

type NotificationInsert = Database["public"]["Tables"]["notification"]["Insert"];

export async function createNotification(input: {
  profileId: string;
  title: string;
  message: string;
  type: NotificationType;
  relatedEntityId?: string;
}): Promise<void> {
  const supabase = await getSupabaseServiceRole();
  const insertValue: NotificationInsert = {
    profile_id: input.profileId,
    title: input.title,
    message: input.message,
    notification_type: input.type,
    related_entity_id: input.relatedEntityId ?? null,
  };
  const { error } = await supabase.from("notification").insert(insertValue);
  if (error) throw new Error(`Failed to create notification: ${error.message}`);

  try {
    await sendEmailNotification(input);
  } catch {
    // Email failure is logged but does not block in-app notification.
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