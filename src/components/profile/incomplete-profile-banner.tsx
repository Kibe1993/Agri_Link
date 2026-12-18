import Link from "next/link";
import type { ProfileOverview } from "@/types/unified-profile.types";
import styles from "./incomplete-profile-banner.module.css";

type IncompleteProfileBannerProps = {
  profile: ProfileOverview;
  username: string;
};

export function IncompleteProfileBanner({ profile, username }: IncompleteProfileBannerProps) {
  const steps = [
    profile.onboarding_completed,
    profile.profile_completed,
    profile.first_listing_onboarding_completed,
  ];
  const completedCount = steps.filter(Boolean).length;
  const percentage = Math.round((completedCount / steps.length) * 100);
  const isComplete = completedCount === steps.length;

  return (
    <div className={styles.banner} data-complete={isComplete}>
      <div className={styles.content}>
        <div className={styles.labelRow}>
          <span className={styles.label}>Profile setup</span>
          <span className={styles.percentage}>{percentage}%</span>
        </div>
        <div className={styles.progressBar} role="progressbar" aria-valuenow={percentage} aria-valuemin={0} aria-valuemax={100}>
          <div className={styles.progressFill} style={{ width: `${percentage}%` }} />
        </div>
        {!isComplete && (
          <Link href={`/profile/${username}/settings`} className={styles.cta}>
            Complete profile
          </Link>
        )}
      </div>
    </div>
  );
}