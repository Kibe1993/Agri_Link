import Link from "next/link";
import { Building2 } from "lucide-react";
import { getSupabasePublic } from "@/lib/supabase/public";
import { PageHeader } from "@/components/ui/page-header";
import { InstitutionalOfferingCard } from "@/components/institutional-offering-card";
import styles from "./page.module.css";

const OFFERING_TYPES = [
  { value: "loan", label: "Loans" },
  { value: "financing_programme", label: "Financing" },
  { value: "savings_product", label: "Savings" },
  { value: "insurance_product", label: "Insurance" },
  { value: "cooperative_programme", label: "Cooperative" },
  { value: "grant_initiative", label: "Grants" },
];

export default async function FinanceMarketplacePage() {
  const supabase = await getSupabasePublic();

  const { data: offerings } = await supabase
    .from("institutional_offering")
    .select(`
      id,
      title,
      slug,
      description,
      offering_type,
      organisation_id,
      application_method,
      external_application_url,
      loan_amount_min,
      loan_amount_max,
      interest_rate_min,
      interest_rate_max
    `)
    .eq("status", "active")
    .eq("moderation_status", "approved")
    .order("created_at", { ascending: false })
    .limit(24);

  const offeringsList = (offerings ?? []) as Array<{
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
  }>;

  return (
    <div className={styles.page}>
      <PageHeader
        title="Financial Products"
        description="Discover loans, savings, insurance, and grant programmes from verified institutions."
      />

      <div className={styles.filters}>
        {OFFERING_TYPES.map((type) => (
          <Link
            key={type.value}
            href={`/finance?type=${type.value}`}
            className={styles.filterTag}
          >
            {type.label}
          </Link>
        ))}
      </div>

      {offeringsList.length === 0 ? (
        <div className={styles.emptyState}>
          <Building2 className={styles.emptyIcon} />
          <h2 className={styles.emptyTitle}>No financial products available yet</h2>
          <p className={styles.emptyText}>
            Financial offerings from verified institutions will appear here.
          </p>
        </div>
      ) : (
        <div className={styles.grid}>
          {offeringsList.map((offering) => (
            <InstitutionalOfferingCard key={offering.id} offering={offering} />
          ))}
        </div>
      )}
    </div>
  );
}