import { getSupabasePublic } from "@/lib/supabase/public";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { InstitutionalFilterSidebar } from "@/components/institutional-filter-sidebar";
import { InstitutionalOfferingCard } from "@/components/institutional-offering-card";
import { Building2 } from "lucide-react";
import styles from "./page.module.css";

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

      <div className={styles.layout}>
        <InstitutionalFilterSidebar />

        <main className={styles.main}>
          {offeringsList.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="No financial products available yet"
              message="Financial offerings from verified institutions will appear here."
            />
          ) : (
            <div className={styles.grid}>
              {offeringsList.map((offering) => (
                <InstitutionalOfferingCard key={offering.id} offering={offering} />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}