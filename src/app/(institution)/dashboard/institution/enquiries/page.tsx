import { getSession } from "@/services/auth.service";
import { getMyInstitution } from "@/services/institution-profile.service";
import { getEnquiriesForInstitution } from "@/services/institutional-enquiry.service";
import { PageHeader } from "@/components/ui/page-header";
import styles from "./page.module.css";

export default async function InstitutionEnquiriesPage() {
  const session = await getSession();
  if (!session?.profile) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Enquiries</h1>
        <p className={styles.subtitle}>Complete onboarding to view enquiries.</p>
      </div>
    );
  }

  const institution = await getMyInstitution(session.profile.id);
  if (!institution) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Enquiries</h1>
        <p className={styles.subtitle}>You are not a member of any institution.</p>
      </div>
    );
  }

  const enquiries = await getEnquiriesForInstitution(session, institution.id).catch(() => []);

  return (
    <div className={styles.page}>
      <PageHeader title="Enquiries" description="Enquiries and referral tracking for your offerings." />
      {enquiries.length === 0 ? (
        <div className={styles.emptyState}>
          <h2 className={styles.emptyTitle}>No enquiries yet</h2>
          <p className={styles.emptyText}>
            When someone enquires about your offerings, they will appear here.
          </p>
        </div>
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
              {enquiry.referred_at && (
                <div className={styles.referral}>
                  <span className={styles.referralLabel}>Referred on:</span>
                  <span className={styles.referralDate}>
                    {new Date(enquiry.referred_at).toLocaleDateString()}
                  </span>
                </div>
              )}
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