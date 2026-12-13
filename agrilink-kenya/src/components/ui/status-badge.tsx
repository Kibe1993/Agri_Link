import styles from "./status-badge.module.css";

type StatusVariant = "default" | "success" | "warning" | "error" | "info" | "neutral";

type StatusBadgeProps = {
  status: string;
  variant?: StatusVariant;
};

const VARIANT_MAP: Record<string, StatusVariant> = {
  active: "success",
  approved: "success",
  pending_review: "warning",
  pending: "warning",
  draft: "neutral",
  paused: "neutral",
  suspended: "error",
  rejected: "error",
  sold: "default",
  expired: "neutral",
  corrections_requested: "warning",
  awaiting_payment: "warning",
  payment_processing: "info",
  fulfilled: "success",
  deleted: "neutral",
  open: "info",
  closed: "neutral",
  resolved: "success",
  in_progress: "info",
  on_hold: "warning",
};

const LABEL_MAP: Record<string, string> = {
  pending_review: "Pending review",
  corrections_requested: "Corrections requested",
  awaiting_payment: "Awaiting payment",
  payment_processing: "Processing payment",
  in_progress: "In progress",
  on_hold: "On hold",
};

function formatLabel(status: string): string {
  return status
    .replace(/_/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase());
}

export function StatusBadge({ status, variant }: StatusBadgeProps) {
  const resolvedVariant = variant ?? VARIANT_MAP[status] ?? "default";
  const label = LABEL_MAP[status] ?? formatLabel(status);
  return (
    <span className={`${styles.badge} ${styles[resolvedVariant]}`}>
      {label}
    </span>
  );
}