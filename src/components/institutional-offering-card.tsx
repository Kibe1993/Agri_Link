"use client";

import { Tag, ExternalLink } from "lucide-react";
import type { VerificationStatus } from "@/types/auth.types";
import { CardShell } from "@/components/cards/card-shell";
import { CardActions } from "@/components/cards/card-actions";
import { TruncatedText } from "@/components/cards/truncated-text";
import { VerificationIndicator } from "@/components/ui/verification-indicator";
import { formatRelativeTime } from "@/lib/format-time";
import styles from "./institutional-offering-card.module.css";

export type InstitutionalOfferingCardData = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  offering_type: string;
  organisation_id: string;
  application_method: string;
  external_application_url: string | null;
  loan_amount_min: number | null;
  loan_amount_max: number | null;
  interest_rate_min: number | null;
  interest_rate_max: number | null;
  organisation_name?: string | null;
  organisation_logo_url?: string | null;
  created_at?: string;
  comment_count?: number;
  favorite_count?: number;
  dislike_count?: number;
};

type Props = {
  offering: InstitutionalOfferingCardData;
  verification_status?: VerificationStatus;
  initialIsFavorited?: boolean;
};

export function InstitutionalOfferingCard({ offering, verification_status, initialIsFavorited }: Props) {
  const typeLabel = offering.offering_type.replace(/_/g, " ");
  const detailHref = `/finance/${offering.id}`;

  const sellerName = offering.organisation_name ?? "Financial institution";
  const sellerInitial = offering.organisation_name?.charAt(0).toUpperCase() ?? "F";
  const relativeTime = offering.created_at ? formatRelativeTime(offering.created_at) : "";

  const header = (
    <div className={styles.headerRow}>
      <div className={styles.posterLeft}>
        {offering.organisation_logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element -- external org logo, unknown domain
          <img
            src={offering.organisation_logo_url}
            alt={sellerName}
            className={styles.avatar}
            loading="lazy"
          />
        ) : (
          <div className={styles.avatarPlaceholder} aria-hidden="true">
            {sellerInitial}
          </div>
        )}
        <div className={styles.posterText}>
          <span className={styles.sellerName}>{sellerName}</span>
          {relativeTime && <span className={styles.timestamp}>{relativeTime}</span>}
        </div>
      </div>
      <div className={styles.headerRight}>
        <Tag className={styles.typeIcon} aria-hidden="true" />
        {typeLabel}
      </div>
    </div>
  );

  const footer = (
    <>
      <span className={styles.footerLeft}>
        {offering.application_method === "external_redirect" && (
          <>
            <ExternalLink className={styles.externalIcon} aria-hidden="true" />
            Apply on official site
          </>
        )}
        {offering.application_method === "contact_enquiry" && (
          <span className={styles.enquiry}>Enquire to apply</span>
        )}
      </span>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--space-1)" }}>
        {verification_status && (
          <VerificationIndicator status={verification_status} size="sm" />
        )}
        <CardActions
          listingId={offering.id}
          listingSlug={offering.slug}
          initialIsFavorited={initialIsFavorited}
          initialCommentCount={offering.comment_count ?? 0}
          initialFavoriteCount={offering.favorite_count ?? 0}
          initialDislikeCount={offering.dislike_count ?? 0}
        />
      </div>
    </>
  );

  return (
    <CardShell href={detailHref} image={null} header={header} footer={footer}>
      <h3 className={styles.title}>{offering.title}</h3>
      {offering.description && (
        <TruncatedText text={offering.description} href={detailHref} />
      )}
      <div className={styles.financialInfo}>
        {offering.loan_amount_min != null && (
          <span className={styles.financialItem}>
            From KES {offering.loan_amount_min.toLocaleString()}
            {offering.loan_amount_max != null &&
              ` to KES ${offering.loan_amount_max.toLocaleString()}`}
          </span>
        )}
        {offering.interest_rate_min != null && (
          <span className={styles.financialItem}>
            {offering.interest_rate_min}%
            {offering.interest_rate_max != null && ` – ${offering.interest_rate_max}%`} interest
          </span>
        )}
      </div>
    </CardShell>
  );
}