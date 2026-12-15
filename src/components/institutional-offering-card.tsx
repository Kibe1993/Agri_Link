import Link from "next/link";
import { Building2, Tag, ExternalLink } from "lucide-react";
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
};

type Props = {
  offering: InstitutionalOfferingCardData;
};

export function InstitutionalOfferingCard({ offering }: Props) {
  const typeLabel = offering.offering_type.replace(/_/g, " ");

  return (
    <Link href={`/finance/${offering.id}`} className={styles.card}>
      <div className={styles.content}>
        <h3 className={styles.title}>{offering.title}</h3>
        <span className={styles.type}>
          <Tag className={styles.typeIcon} />
          {typeLabel}
        </span>
        {offering.description && (
          <p className={styles.description}>{offering.description.slice(0, 120)}</p>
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
        <div className={styles.footer}>
          {offering.application_method === "external_redirect" && (
            <span className={styles.applyExternal}>
              <ExternalLink className={styles.externalIcon} />
              Apply on official site
            </span>
          )}
          {offering.application_method === "contact_enquiry" && (
            <span className={styles.enquiry}>Enquire to apply</span>
          )}
        </div>
      </div>
    </Link>
  );
}