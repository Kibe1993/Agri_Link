export type NotificationType =
  | "listing_submitted"
  | "payment_confirmed"
  | "moderation_approved"
  | "moderation_rejected"
  | "corrections_requested"
  | "listing_expiry"
  | "renewal"
  | "account_event"
  | "saved_search_match"
  | "comment_received"
  | "reply_received"
  | "comment_moderation";

export type Notification = {
  id: string;
  profile_id: string;
  title: string;
  message: string;
  notification_type: NotificationType;
  related_entity_id: string | null;
  is_read: boolean;
  created_at: string;
};