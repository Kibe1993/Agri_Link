"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { useUnreadNotificationCount } from "@/lib/hooks/use-notifications";
import styles from "./notification-bell.module.css";

/**
 * Notification bell icon with unread count badge.
 * Links to /notifications page. Only renders meaningful content
 * when the user is signed in (the caller ensures this).
 */
export function NotificationBell() {
  const { data: unreadCount } = useUnreadNotificationCount();
  const count = unreadCount ?? 0;

  return (
    <Link
      href="/notifications"
      className={styles.bell}
      aria-label={count > 0 ? `Notifications (${count} unread)` : "Notifications"}
    >
      <Bell className={styles.icon} aria-hidden="true" />
      {count > 0 && (
        <span className={styles.badge} aria-hidden="true">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}