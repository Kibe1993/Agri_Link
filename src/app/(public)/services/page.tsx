import { getSupabasePublic } from "@/lib/supabase/public";
import { ServiceCard } from "@/components/service-card";
import { ServiceFilterSidebar } from "@/components/service-filter-sidebar";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Briefcase } from "lucide-react";
import styles from "./page.module.css";

export default async function ServicesMarketplacePage() {
  const supabase = await getSupabasePublic();

  const { data: offerings } = await supabase
    .from("service_offering")
    .select(`
      id,
      title,
      slug,
      description,
      pricing_model,
      price,
      category:category_id ( id, name, slug ),
      provider:provider_profile_id ( id, full_name, profile_image_url ),
      service_offering_image!left ( image_url, is_primary, display_order )
    `)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(24);

  const services = (offerings ?? []) as Array<{
    id: string;
    title: string;
    slug: string;
    description: string | null;
    pricing_model: string;
    price: number | null;
    category: { id: string; name: string; slug: string } | null;
    provider: { id: string; full_name: string | null; profile_image_url: string | null } | null;
    service_offering_image: Array<{ image_url: string | null; is_primary: boolean; display_order: number }> | null;
  }>;

  return (
    <div className={styles.page}>
      <PageHeader title="Professional Services" description="Find agricultural experts, consultants, and service providers." />

      <div className={styles.layout}>
        <ServiceFilterSidebar />

        <main className={styles.main}>
          {services.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title="No services available yet"
              message="Professional service offerings will appear here once providers list them."
            />
          ) : (
            <div className={styles.grid}>
              {services.map((service) => (
                <ServiceCard key={service.id} service={service} />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}