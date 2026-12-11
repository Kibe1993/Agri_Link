export type NotificationType =
  | "listing_payment_successful"
  | "listing_submitted"
  | "listing_approved"
  | "listing_rejected"
  | "listing_expiring_soon"
  | "listing_expired"
  | "buyer_request_published"
  | "account_action_required";

export type Notification = {
  id: string;
  profile_id: string;
  title: string;
  message: string;
  notification_type: string;
  related_entity_id: string | null;
  is_read: boolean;
  created_at: string;
};