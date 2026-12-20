import styles from "./listing-status-badge.module.css";

type StatusVariant =
  | "unpublished"
  | "pending"
  | "published"
  | "rejected"
  | "expired"
  | "paused"
  | "sold";

type StatusMapping = {
  label: string;
  variant: StatusVariant;
};

export const STATUS_BADGE_MAP: Record<string, StatusMapping> = {
  draft: { label: "Unpublished", variant: "unpublished" },
  awaiting_payment: { label: "Unpublished", variant: "unpublished" },
  payment_processing: { label: "Unpublished", variant: "unpublished" },
  pending_review: { label: "Pending review", variant: "pending" },
  corrections_requested: { label: "Pending review", variant: "pending" },
  active: { label: "Published", variant: "published" },
  rejected: { label: "Rejected", variant: "rejected" },
  expired: { label: "Expired", variant: "expired" },
  suspended: { label: "Paused", variant: "paused" },
  sold: { label: "Sold", variant: "sold" },
};

type ListingStatusBadgeProps = {
  status: string;
  size?: "sm" | "md";
};

export function ListingStatusBadge({ status, size = "md" }: ListingStatusBadgeProps) {
  const mapping = STATUS_BADGE_MAP[status];
  if (!mapping) return null;

  const sizeClass = size === "sm" ? styles.sm : styles.md;

  return (
    <span className={`${styles.badge} ${styles[mapping.variant]} ${sizeClass}`}>
      {mapping.label}
    </span>
  );
}