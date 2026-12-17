import Link from "next/link";
import type { ProfileOverview } from "@/types/unified-profile.types";
import styles from "./incomplete-profile-banner.module.css";

type IncompleteProfileBannerProps = {
  profile: ProfileOverview;
  username: string;
};

export function IncompleteProfileBanner({ profile, username }: IncompleteProfileBannerProps) {
  const missingOptional =
    !profile.profile_description ||
    !profile.profile_image_url ||
    profile.activities.length === 0;

  if (!missingOptional) return null;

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