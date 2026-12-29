import { Bell, CheckCircle, AlertCircle, Info, CheckCheck, Trash2 } from "lucide-react";
import type { Notification } from "@/types/notification.types";
import { getNotificationTypeConfig } from "@/lib/notification-types";
import styles from "./notifications-list.module.css";

export function NotificationsList({ notifications }: { notifications: Notification[] }) {
  if (notifications.length === 0) {
    return (
      <div className={styles.emptyState}>
        <Bell className={styles.emptyIcon} />
        <p className={styles.emptyText}>No notifications yet.</p>
      </div>
    );
  }

  return (
    <ul className={styles.list}>
      {notifications.map((notification) => {
        const config = getNotificationTypeConfig(notification.notification_type);
        const Icon = config.icon;
        return (
          <li
            key={notification.id}
            className={`${styles.item} ${notification.is_read ? styles.read : styles.unread}`}
          >
            <Icon className={styles.icon} />
            <div className={styles.body}>
              <p className={styles.title}>{notification.title}</p>
              <p className={styles.message}>{notification.message}</p>
              <p className={styles.timestamp}>{new Date(notification.created_at).toLocaleString()}</p>
            </div>
            {!notification.is_read && <span className={styles.unreadDot} aria-label="Unread" />}
          </li>
        );
      })}
    </ul>
  );
}