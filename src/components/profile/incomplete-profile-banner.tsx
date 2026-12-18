import Link from "next/link";
import type { ProfileOverview } from "@/types/unified-profile.types";
import styles from "./incomplete-profile-banner.module.css";

type IncompleteProfileBannerProps = {
  profile: ProfileOverview;
  username: string;
};

export function IncompleteProfileBanner({ profile, username }: IncompleteProfileBannerProps) {
  const incomplete =
    !profile.profile_completed ||
    !profile.first_listing_onboarding_completed;

  if (!incomplete) return null;

  return (
    <div className={styles.banner}>
      <div className={styles.content}>
        <p className={styles.text}>Complete your profile to get the most out of AgriLink.</p>
        <Link href={`/profile/${username}/settings`} className={styles.cta}>
          Complete profile
        </Link>
      </div>
    </div>
  );
}