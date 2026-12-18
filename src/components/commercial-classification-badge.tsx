import type { CommercialBracketSummary } from "@/types/unified-profile.types";
import styles from "./commercial-classification-badge.module.css";

type CommercialClassificationBadgeProps = {
  isCommercial: boolean;
  bracket?: CommercialBracketSummary | null;
  cost?: number;
  currency?: string;
};

export function CommercialClassificationBadge({
  isCommercial,
  bracket,
  cost,
  currency = "KES",
}: CommercialClassificationBadgeProps) {
  if (!isCommercial) {
    return <span className={`${styles.badge} ${styles.community}`}>Community — Free</span>;
  }

  const label = bracket?.display_name ?? "Commercial";
  const costText = cost && cost > 0 ? `${currency} ${cost}` : "Free";

  return (
    <span className={`${styles.badge} ${styles.commercial}`}>
      {label} — {costText}
    </span>
  );
}