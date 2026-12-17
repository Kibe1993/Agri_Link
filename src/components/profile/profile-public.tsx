import Image from "next/image";
import { ShieldCheck } from "lucide-react";
import type { ProfilePublic as ProfilePublicType } from "@/types/unified-profile.types";
import styles from "./profile-public.module.css";

type ProfilePublicProps = {
  profile: ProfilePublicType;
};

export function ProfilePublic({ profile }: ProfilePublicProps) {
  const isVerified = profile.verification_state === "verified";

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        {profile.profile_image_url && (
          <Image className={styles.avatar} src={profile.profile_image_url} alt={profile.full_name ?? "Seller"} width={80} height={80} />
        )}
        <div className={styles.headerInfo}>
          <h1 className={styles.name}>{profile.full_name ?? "Anonymous seller"}</h1>
          {profile.locality && <p className={styles.location}>{profile.locality}</p>}
          {isVerified && (
            <span className={styles.verifiedBadge}>
              <ShieldCheck className={styles.verifiedIcon} /> Verified
            </span>
          )}
          <p className={styles.memberSince}>Member since {new Date(profile.created_at).getFullYear()}</p>
        </div>
      </header>

      {profile.profile_description && (
        <p className={styles.description}>{profile.profile_description}</p>
      )}

      <section className={styles.activities}>
        {profile.activities.map((activity) => (
          <span key={activity} className={styles.activityChip}>{activity.replace(/_/g, " ")}</span>
        ))}
      </section>

      <section className={styles.listings}>
        <h2 className={styles.sectionTitle}>Listings ({profile.publicListingCount})</h2>
        {profile.publicListingCount === 0 ? (
          <p className={styles.empty}>No published listings yet.</p>
        ) : (
          <p className={styles.listingCount}>This seller has {profile.publicListingCount} published listing(s).</p>
        )}
      </section>
    </div>
  );
}