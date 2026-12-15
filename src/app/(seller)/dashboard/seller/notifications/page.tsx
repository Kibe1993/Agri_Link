import { getSession } from "@/services/auth.service";
import { getNotifications } from "@/services/notification.service";
import { NotificationsList } from "@/components/notifications-list";
import { PageHeader } from "@/components/ui/page-header";
import styles from "./page.module.css";

export default async function SellerNotificationsPage() {
  const session = await getSession();
  if (!session?.profile) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Notifications</h1>
        <p className={styles.subtitle}>Complete your profile to view notifications.</p>
      </div>
    );
  }

  const notifications = await getNotifications(session);

  return (
    <div className={styles.page}>
      <PageHeader title="Notifications" />
      <NotificationsList notifications={notifications} />
    </div>
  );
}