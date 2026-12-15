import { getSession } from "@/services/auth.service";
import { getDiscoveryFeed } from "@/services/discovery-feed.service";
import { DiscoveryFeed } from "@/components/discovery-feed";
import { PageHeader } from "@/components/ui/page-header";
import styles from "./page.module.css";

export default async function DiscoveryPage() {
  const session = await getSession();
  if (!session?.profile) {
    return (
      <div className={styles.page}>
        <PageHeader title="Discovery feed" description="Sign in and complete your profile to get personalized recommendations." />
      </div>
    );
  }

  const feed = await getDiscoveryFeed(session.profile.id, 1, 20);

  return (
    <div className={styles.page}>
      <PageHeader
        title="Discovery feed"
        description="Listings matched to your saved searches, interests, and location."
      />
      <DiscoveryFeed initialItems={feed.items} initialHasHistory={feed.has_history} />
    </div>
  );
}