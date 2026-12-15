import Link from "next/link";
import { Briefcase } from "lucide-react";
import { getSupabasePublic } from "@/lib/supabase/public";
import { ServiceCard } from "@/components/service-card";
import { PageHeader } from "@/components/ui/page-header";
import styles from "./page.module.css";

export default async function ServicesMarketplacePage() {
  const supabase = await getSupabasePublic();

  const { data: categories } = await supabase
    .from("category")
    .select("id, name, slug")
    .eq("applicable_offering_family", "professional_service")
    .is("parent_category_id", null)
    .order("name");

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

      {categories && categories.length > 0 && (
        <div className={styles.categories}>
          {(categories as Array<{ id: string; name: string; slug: string }>).map((cat) => (
            <Link key={cat.id} href={`/services?category=${cat.slug}`} className={styles.categoryTag}>
              {cat.name}
            </Link>
          ))}
        </div>
      )}

      {services.length === 0 ? (
        <div className={styles.emptyState}>
          <Briefcase className={styles.emptyIcon} />
          <h2 className={styles.emptyTitle}>No services available yet</h2>
          <p className={styles.emptyText}>Professional service offerings will appear here.</p>
        </div>
      ) : (
        <div className={styles.grid}>
          {services.map((service) => (
            <ServiceCard key={service.id} service={service} />
          ))}
        </div>
      )}
    </div>
  );
}