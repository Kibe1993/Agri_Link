/**
 * @deprecated Replaced by `ListingStatusBadge` for primary listing status display.
 * Retained for admin/debug contexts only. Do not use for primary listing status badges.
 */
import styles from "./listing-status-badges.module.css";

type ListingStatusBadgesProps = {
  paymentState: string | null;
  entitlementState: string | null;
  verificationState: string | null;
  moderationStatus: string | null;
  publicationState: string | null;
  isCommercial: boolean | null;
};

type BadgeConfig = {
  label: string;
  value: string | null;
  variant: "payment" | "entitlement" | "verification" | "moderation" | "publication";
};

export function ListingStatusBadges({
  paymentState,
  entitlementState,
  verificationState,
  moderationStatus,
  publicationState,
}: ListingStatusBadgesProps) {
  const badges: BadgeConfig[] = [
    { label: "Payment", value: paymentState, variant: "payment" },
    { label: "Entitlement", value: entitlementState, variant: "entitlement" },
    { label: "Verification", value: verificationState, variant: "verification" },
    { label: "Moderation", value: moderationStatus, variant: "moderation" },
    { label: "Publication", value: publicationState, variant: "publication" },
  ];

  return (
    <div className={styles.container}>
      {badges.map((badge) => (
        <span
          key={badge.label}
          className={`${styles.badge} ${styles[badge.variant]}`}
          title={`${badge.label}: ${badge.value ?? "not set"}`}
        >
          {badge.value ?? "—"}
        </span>
      ))}
    </div>
  );
}