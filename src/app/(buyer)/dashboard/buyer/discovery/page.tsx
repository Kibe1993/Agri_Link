import { getSession } from "@/services/auth.service";
import { getDiscoveryFeed } from "@/services/discovery-feed.service";
import { DiscoveryFeed } from "@/components/discovery-feed";
import styles from "./page.module.css";

export default async function DiscoveryPage() {
  const session = await getSession();
  if (!session?.profile) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Discovery feed</h1>
        <p className={styles.subtitle}>Sign in and complete your profile to get personalized recommendations.</p>
      </div>
    );
  }

  const feed = await getDiscoveryFeed(session.profile.id, 1, 20);

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Discovery feed</h1>
      <p className={styles.subtitle}>
        Listings matched to your saved searches, interests, and location.
      </p>
      <DiscoveryFeed initialItems={feed.items} initialHasHistory={feed.has_history} />
    </div>
  );
}