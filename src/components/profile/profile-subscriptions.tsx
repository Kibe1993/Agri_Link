import styles from "./profile-subscriptions.module.css";

type Subscription = { id: string; package: string; status: string; expires_at: string | null; created_at: string };

export function ProfileSubscriptions({ subscriptions }: { subscriptions: Subscription[] }) {
  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Subscriptions</h1>
      {subscriptions.length === 0 ? (
        <p className={styles.empty}>No subscriptions yet.</p>
      ) : (
        <ul className={styles.list}>
          {subscriptions.map((sub) => (
            <li key={sub.id} className={styles.row}>
              <span className={styles.plan}>{sub.package}</span>
              <span className={styles.status}>{sub.status}</span>
              {sub.expires_at && <span className={styles.expires}>Expires: {new Date(sub.expires_at).toLocaleDateString()}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}