import Link from "next/link";
import { ListingStatusBadge } from "@/components/profile/listing-status-badge";
import { ListingOwnerActions } from "@/components/listing-owner-actions";
import styles from "./profile-posts.module.css";

type Post = {
  id: string;
  title: string;
  slug: string;
  price: number;
  currency: string;
  status: string;
  publication_state: string | null;
  payment_state: string | null;
  entitlement_state: string | null;
  verification_state: string | null;
  moderation_status: string | null;
  commercial_classification: boolean | null;
  commercial_bracket_id: string | null;
  created_at: string;
};

type ProfilePostsProps = {
  posts: Post[];
  username: string;
};

const FILTER_TABS = [
  { label: "All", param: "" },
  { label: "Drafts", param: "draft" },
  { label: "Published", param: "published" },
  { label: "Expired", param: "expired" },
  { label: "Paused", param: "paused" },
];

export function ProfilePosts({ posts, username }: ProfilePostsProps) {
  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>Your posts</h1>
        <Link href="/create" className={styles.createLink}>Create post</Link>
      </header>

      <nav className={styles.filters} aria-label="Post filters">
        {FILTER_TABS.map((tab) => (
          <Link
            key={tab.label}
            href={tab.param ? `/profile/${username}/posts?filter=${tab.param}` : `/profile/${username}/posts`}
            className={styles.filterTab}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      {posts.length === 0 ? (
        <div className={styles.empty}>
          <p>No posts yet.</p>
          <Link href="/create" className={styles.createLink}>Create your first post</Link>
        </div>
      ) : (
        <ul className={styles.list}>
          {posts.map((post) => (
            <li key={post.id} className={styles.row}>
              <div className={styles.rowInfo}>
                <Link href={`/listings/${post.slug}`} className={styles.rowTitle}>{post.title}</Link>
                <span className={styles.rowPrice}>{post.currency} {post.price}</span>
              </div>
              <ListingStatusBadge status={post.status} />
              <ListingOwnerActions
                listingId={post.id}
                status={post.status}
                slug={post.slug}
                listingTitle={post.title}
                isCommercial={post.commercial_classification ?? false}
                variant="compact"
                refreshAfterDelete
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}