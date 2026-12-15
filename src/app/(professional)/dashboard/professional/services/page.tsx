import Link from "next/link";
import { Briefcase } from "lucide-react";
import { getSession } from "@/services/auth.service";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import styles from "./page.module.css";

export default async function ProfessionalServicesPage() {
  const session = await getSession();
  if (!session?.profile) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>My services</h1>
        <p className={styles.subtitle}>Complete your profile to manage services.</p>
      </div>
    );
  }

  const supabase = await getSupabaseAuthenticated();
  const { data: offerings } = await supabase
    .from("service_offering")
    .select(`
      id,
      title,
      slug,
      status,
      pricing_model,
      category:category_id ( id, name ),
      created_at
    `)
    .eq("provider_profile_id", session.profile.id)
    .order("created_at", { ascending: false });

  const services = (offerings ?? []) as Array<{
    id: string;
    title: string;
    slug: string;
    status: string;
    pricing_model: string;
    category: { id: string; name: string } | null;
    created_at: string;
  }>;

  return (
    <div className={styles.page}>
      <PageHeader title="My services" description="Manage your professional service offerings." />
      <div className={styles.header}>
        <Button as="link" href="/dashboard/professional/services/new" variant="primary">Create service</Button>
      </div>

      {services.length === 0 ? (
        <EmptyState icon={Briefcase} title="No services yet" message="Create your first service offering." />
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Service</th>
                <th>Category</th>
                <th>Pricing</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {services.map((service) => (
                <tr key={service.id}>
                  <td>{service.title}</td>
                  <td>{service.category?.name ?? "—"}</td>
                  <td>{service.pricing_model.replace(/_/g, " ")}</td>
                  <td>
                    <span className={`${styles.statusBadge} ${styles[`status_${service.status}`] ?? ""}`}>
                      {service.status.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td>{new Date(service.created_at).toLocaleDateString()}</td>
                  <td>
                    <Link href={`/services/${service.id}`} className={styles.actionLink}>View</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}