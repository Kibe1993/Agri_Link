import { FileText } from "lucide-react";
import { getSession } from "@/services/auth.service";
import { getMyBuyerRequests } from "@/services/buyer-request.service";
import { getCategoryTree } from "@/services/category.service";
import { getCounties } from "@/services/profile.service";
import { BuyerRequestForm } from "@/components/buyer-request-form";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import type { CategoryTreeNode } from "@/types/category.types";
import type { County } from "@/types/auth.types";
import styles from "./page.module.css";

export default async function MyRequestsPage() {
  const session = await getSession();
  if (!session?.profile) {
    return (
      <div className={styles.page}>
        <PageHeader title="My requests" description="Complete your profile to post buyer requests." />
      </div>
    );
  }

  const [requests, categoryTree, counties] = await Promise.all([
    getMyBuyerRequests(session),
    getCategoryTree(),
    getCounties(),
  ]);

  return (
    <div className={styles.page}>
      <PageHeader title="My requests" />

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Post a new request</h2>
        <BuyerRequestForm categories={categoryTree as CategoryTreeNode[]} counties={counties as County[]} />
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Your requests</h2>
        {requests.length === 0 ? (
          <EmptyState icon={FileText} title="No buyer requests yet" message="You have not posted any buyer requests yet." />
        ) : (
          <ul className={styles.list}>
            {requests.map((request) => (
              <li key={request.id} className={styles.card}>
                <div className={styles.cardHeader}>
                  <h3 className={styles.cardTitle}>{request.title}</h3>
                  <span className={`${styles.statusBadge} ${styles[`status_${request.status}`] ?? ""}`}>
                    {request.status}
                  </span>
                </div>
                {request.description && <p className={styles.cardDescription}>{request.description}</p>}
                <div className={styles.cardMeta}>
                  {request.quantity !== null && (
                    <span>{request.quantity.toLocaleString()}{request.quantity_unit ? ` ${request.quantity_unit}` : ""}</span>
                  )}
                  {request.locality && <span>{request.locality}</span>}
                  <span>Expires {new Date(request.expires_at).toLocaleDateString()}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}