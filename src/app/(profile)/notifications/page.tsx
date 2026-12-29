"use client";

import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Trash2, Loader2 } from "lucide-react";
import {
  useNotifications,
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
  useDeleteNotification,
} from "@/lib/hooks/use-notifications";
import { getNotificationTypeConfig } from "@/lib/notification-types";
import type { Notification, NotificationType } from "@/types/notification.types";
import styles from "@/components/notifications-list.module.css";

/**
 * Map a notification type + related_entity_id to a navigable URL.
 * Returns null if the notification doesn't link to a page.
 */
function resolveNotificationHref(type: NotificationType, entityId: string | null): string | null {
  if (!entityId) return null;
  switch (type) {
    case "listing_submitted":
    case "payment_confirmed":
    case "moderation_approved":
    case "moderation_rejected":
    case "corrections_requested":
    case "listing_expiry":
    case "renewal":
    case "saved_search_match":
    case "comment_received":
    case "reply_received":
    case "comment_moderation":
      return `/listings/${entityId}`;
    case "account_event":
      return null;
    default:
      return null;
  }
}

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  const now = Date.now();
  const diffMs = now - date.getTime();
  const diffMin = Math.floor(diffMs / 60_000);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString();
}

function NotificationItem({
  notification,
  onMarkRead,
  onDelete,
  onClick,
}: {
  notification: Notification;
  onMarkRead: (id: string) => void;
  onDelete: (id: string) => void;
  onClick: (notification: Notification) => void;
}) {
  const config = getNotificationTypeConfig(notification.notification_type);
  const Icon = config.icon;
  const href = resolveNotificationHref(
    notification.notification_type,
    notification.related_entity_id,
  );

  return (
    <li className={`${styles.item} ${notification.is_read ? styles.read : styles.unread}`}>
      <button
        type="button"
        className={styles.clickableBody}
        onClick={() => onClick(notification)}
        disabled={!href}
        aria-label={href ? "View listing" : undefined}
      >
        <Icon className={styles.icon} />
        <div className={styles.body}>
          <p className={styles.title}>{notification.title}</p>
          <p className={styles.message}>{notification.message}</p>
          <p className={styles.timestamp}>{formatTimestamp(notification.created_at)}</p>
        </div>
        {!notification.is_read && <span className={styles.unreadDot} aria-label="Unread" />}
      </button>
      <div className={styles.actions}>
        {!notification.is_read && (
          <button
            type="button"
            className={styles.actionButton}
            onClick={() => onMarkRead(notification.id)}
            aria-label="Mark as read"
          >
            <CheckCheck className={styles.actionIcon} />
          </button>
        )}
        <button
          type="button"
          className={styles.actionButton}
          onClick={() => onDelete(notification.id)}
          aria-label="Delete notification"
        >
          <Trash2 className={styles.actionIcon} />
        </button>
      </div>
    </li>
  );
}

export default function NotificationsPage() {
  const router = useRouter();
  const { data, isLoading, isError, error, refetch } = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const del = useDeleteNotification();

  const notifications = data?.notifications ?? [];
  const hasUnread = notifications.some((n) => !n.is_read);

  function handleMarkRead(id: string) {
    markRead.mutate(id);
  }

  function handleDelete(id: string) {
    del.mutate(id);
  }

  function handleMarkAllRead() {
    markAllRead.mutate();
  }

  function handleNotificationClick(notification: Notification) {
    // Mark as read when clicked
    if (!notification.is_read) {
      markRead.mutate(notification.id);
    }
    // Navigate to the related listing
    const href = resolveNotificationHref(
      notification.notification_type,
      notification.related_entity_id,
    );
    if (href) {
      router.push(href);
    }
  }

  if (isLoading) {
    return (
      <div className={styles.emptyState}>
        <Loader2 className={styles.emptyIcon} style={{ animation: "spin 1s linear infinite" }} />
        <p className={styles.emptyText}>Loading notifications…</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className={styles.emptyState}>
        <Bell className={styles.emptyIcon} />
        <p className={styles.emptyText}>
          {error instanceof Error ? error.message : "Failed to load notifications."}
        </p>
        <button type="button" onClick={() => void refetch()} className={styles.actionButton}>
          Retry
        </button>
      </div>
    );
  }

  if (notifications.length === 0) {
    return (
      <div className={styles.emptyState}>
        <Bell className={styles.emptyIcon} />
        <p className={styles.emptyText}>No notifications yet.</p>
      </div>
    );
  }

  return (
    <section>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Notifications</h1>
        {hasUnread && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={markAllRead.isPending}
            className={styles.markAllButton}
          >
            <CheckCheck className={styles.actionIcon} />
            Mark all as read
          </button>
        )}
      </div>
      <ul className={styles.list}>
        {notifications.map((notification) => (
          <NotificationItem
            key={notification.id}
            notification={notification}
            onMarkRead={handleMarkRead}
            onDelete={handleDelete}
            onClick={handleNotificationClick}
          />
        ))}
      </ul>
    </section>
  );
}