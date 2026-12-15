import { Mail } from "lucide-react";
import { getSession } from "@/services/auth.service";
import { getEnquiriesForProvider } from "@/services/service-enquiry.service";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import styles from "./page.module.css";

export default async function ProfessionalEnquiriesPage() {
  const session = await getSession();
  if (!session?.profile) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Enquiries</h1>
        <p className={styles.subtitle}>Complete your profile to view enquiries.</p>
      </div>
    );
  }

  const enquiries = await getEnquiriesForProvider(session).catch(() => []);

  return (
    <div className={styles.page}>
      <PageHeader title="Enquiries" description="Service enquiries from farmers and buyers." />
      {enquiries.length === 0 ? (
        <EmptyState icon={Mail} title="No enquiries yet" message="When someone enquires about your services, they will appear here." />
      ) : (
        <ul className={styles.list}>
          {enquiries.map((enquiry) => (
            <li key={enquiry.id} className={styles.listItem}>
              <div className={styles.enquiryHeader}>
                <span className={styles.enquiryDate}>
                  {new Date(enquiry.created_at).toLocaleDateString()}
                </span>
                <span className={`${styles.statusBadge} ${styles[`status_${enquiry.status}`] ?? ""}`}>
                  {enquiry.status}
                </span>
              </div>
              <p className={styles.enquiryMessage}>{enquiry.message}</p>
              {enquiry.provider_response && (
                <div className={styles.response}>
                  <span className={styles.responseLabel}>Your response:</span>
                  <p className={styles.responseText}>{enquiry.provider_response}</p>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}