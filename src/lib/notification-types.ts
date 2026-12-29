import {
  FileText,
  CheckCircle2,
  BadgeCheck,
  XCircle,
  AlertCircle,
  Clock,
  RefreshCw,
  UserCog,
  MessageSquare,
  Reply,
  ShieldAlert,
  Search,
  type LucideIcon,
} from "lucide-react";

export type NotificationTypeValue =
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

type NotificationTypeConfig = {
  label: string;
  icon: LucideIcon;
};

export const notificationTypeRegistry: Record<NotificationTypeValue, NotificationTypeConfig> = {
  listing_submitted: { label: "Listing submitted", icon: FileText },
  payment_confirmed: { label: "Payment confirmed", icon: CheckCircle2 },
  moderation_approved: { label: "Listing approved", icon: BadgeCheck },
  moderation_rejected: { label: "Listing rejected", icon: XCircle },
  corrections_requested: { label: "Corrections requested", icon: AlertCircle },
  listing_expiry: { label: "Listing expiring", icon: Clock },
  renewal: { label: "Renewal", icon: RefreshCw },
  account_event: { label: "Account event", icon: UserCog },
  saved_search_match: { label: "Saved search match", icon: Search },
  comment_received: { label: "New comment", icon: MessageSquare },
  reply_received: { label: "New reply", icon: Reply },
  comment_moderation: { label: "Comment moderated", icon: ShieldAlert },
};

export function getNotificationTypeConfig(type: string): NotificationTypeConfig {
  return notificationTypeRegistry[type as NotificationTypeValue] ?? { label: "Notification", icon: FileText };
}