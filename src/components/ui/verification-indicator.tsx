import { BadgeCheck } from "lucide-react";
import type { VerificationStatus } from "@/types/auth.types";
import styles from "./verification-indicator.module.css";

type VerificationIndicatorProps = {
  status: VerificationStatus;
  size?: "sm" | "md";
  showLabel?: boolean;
};

export function VerificationIndicator({
  status,
  size = "sm",
  showLabel = true,
}: VerificationIndicatorProps) {
  if (status !== "verified") return null;

  const className = `${styles.indicator} ${styles[size]}`;

  return (
    <span className={className} title="Verified">
      <BadgeCheck className={styles.icon} aria-hidden="true" />
      {showLabel && <span className={styles.label}>Verified</span>}
    </span>
  );
}