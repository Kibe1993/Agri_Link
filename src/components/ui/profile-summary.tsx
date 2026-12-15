import Image from "next/image";
import { VerificationIndicator } from "./verification-indicator";
import type { VerificationStatus } from "@/types/auth.types";
import type { Capability } from "@/types/auth.types";
import styles from "./profile-summary.module.css";

const CAPABILITY_LABELS: Record<Capability, string> = {
  buyer: "Buyer",
  individual_seller: "Seller",
  business_seller: "Seller",
  service_provider: "Service Provider",
  supplier: "Supplier",
  institution_representative: "Institution",
  organisation_administrator: "Organisation",
};

type ProfileSummaryProps = {
  name: string;
  avatarUrl?: string | null;
  verificationStatus?: VerificationStatus;
  county?: string | null;
  capabilities?: Capability[];
  size?: "sm" | "md" | "lg";
};

export function ProfileSummary({
  name,
  avatarUrl,
  verificationStatus,
  county,
  capabilities = [],
  size = "md",
}: ProfileSummaryProps) {
  const avatarSize = size === "sm" ? 32 : size === "lg" ? 64 : 48;

  return (
    <div className={`${styles.container} ${styles[size]}`}>
      <div className={styles.avatarWrap}>
        {avatarUrl ? (
          <Image
            src={avatarUrl}
            alt={name}
            width={avatarSize}
            height={avatarSize}
            className={styles.avatar}
          />
        ) : (
          <div className={styles.avatarPlaceholder} style={{ width: avatarSize, height: avatarSize }}>
            {name.charAt(0).toUpperCase()}
          </div>
        )}
      </div>
      <div className={styles.info}>
        <div className={styles.nameRow}>
          <span className={styles.name}>{name}</span>
          {verificationStatus && (
            <VerificationIndicator status={verificationStatus} size="sm" showLabel={false} />
          )}
        </div>
        {county && <span className={styles.county}>{county}</span>}
        {capabilities.length > 0 && (
          <div className={styles.capabilities}>
            {capabilities.map((cap) => (
              <span key={cap} className={styles.capabilityBadge}>
                {CAPABILITY_LABELS[cap]}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}