import Image from "next/image";
import Link from "next/link";
import { Plus, Coins, Receipt, User, Phone, Mail, Tag } from "lucide-react";
import type { ProfileOverview as ProfileOverviewType } from "@/types/unified-profile.types";
import { IncompleteProfileBanner } from "@/components/profile/incomplete-profile-banner";
import styles from "./profile-overview.module.css";

type ProfileOverviewProps = {
  profile: ProfileOverviewType;
  username: string;
};

export function ProfileOverview({ profile, username }: ProfileOverviewProps) {
  const listingCounts = profile.listingCounts;
  const creditBalance = profile.creditBalance ?? 0;
  const subscription = profile.subscriptionStatus;
  const paymentStats = profile.paymentStats;

  const hasContactInfo = profile.phone_number || profile.email || profile.account_type;

  return (
    <div className={styles.container}>
      <IncompleteProfileBanner profile={profile} username={username} />

      <header className={styles.header}>
        {profile.profile_image_url ? (
          <Image className={styles.avatar} src={profile.profile_image_url} alt={profile.full_name ?? "Profile"} width={80} height={80} />
        ) : (
          <div className={styles.avatarFallback} aria-hidden="true">
            <User className={styles.avatarFallbackIcon} />
          </div>
        )}
        <div className={styles.headerInfo}>
          <h1 className={styles.name}>{profile.full_name ?? "Anonymous"}</h1>
          {profile.locality && <p className={styles.location}>{profile.locality}</p>}
          {profile.profile_description && <p className={styles.description}>{profile.profile_description}</p>}
        </div>
      </header>

      {hasContactInfo && (
        <section className={styles.contactInfo}>
          <h2 className={styles.sectionTitle}>Contact information</h2>
          <dl className={styles.contactList}>
            {profile.phone_number && (
              <div className={styles.contactItem}>
                <Phone className={styles.contactIcon} aria-hidden="true" />
                <dt>Phone</dt>
                <dd>{profile.phone_number}</dd>
              </div>
            )}
            {profile.email && (
              <div className={styles.contactItem}>
                <Mail className={styles.contactIcon} aria-hidden="true" />
                <dt>Email</dt>
                <dd>{profile.email}</dd>
              </div>
            )}
            {profile.account_type && (
              <div className={styles.contactItem}>
                <Tag className={styles.contactIcon} aria-hidden="true" />
                <dt>Account type</dt>
                <dd>{profile.account_type}</dd>
              </div>
            )}
          </dl>
        </section>
      )}

      <section className={styles.stats}>
        <div className={styles.statCard}>
          <span className={styles.statValue}>{listingCounts.published}</span>
          <span className={styles.statLabel}>Published</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statValue}>{listingCounts.draft}</span>
          <span className={styles.statLabel}>Drafts</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statValue}>{creditBalance}</span>
          <span className={styles.statLabel}>Credits</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statValue}>{subscription?.isActive ? "Active" : "None"}</span>
          <span className={styles.statLabel}>Subscription</span>
        </div>
      </section>

      <section className={styles.actions}>
        <Link href="/create" className={styles.actionButton}>
          <Plus className={styles.actionIcon} /> Create post
        </Link>
        <Link href={`/profile/${username}/credits`} className={styles.actionButton}>
          <Coins className={styles.actionIcon} /> Buy credits
        </Link>
        <Link href={`/profile/${username}/payments`} className={styles.actionButton}>
          <Receipt className={styles.actionIcon} /> Payments
        </Link>
      </section>

      {paymentStats && (
        <section className={styles.paymentStats}>
          <h2 className={styles.sectionTitle}>Payment summary</h2>
          <div className={styles.paymentRow}>
            <span>Successful: {paymentStats.successful}</span>
            <span>Pending: {paymentStats.pending}</span>
            <span>Failed: {paymentStats.failed}</span>
          </div>
        </section>
      )}
    </div>
  );
}