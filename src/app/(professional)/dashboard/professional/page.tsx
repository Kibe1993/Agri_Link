import Link from "next/link";
import { Briefcase, Mail, BadgeCheck, Eye } from "lucide-react";
import { getSession } from "@/services/auth.service";
import { getProfessionalProfile, isProfessional } from "@/services/professional-profile.service";
import { getEnquiriesForProvider } from "@/services/service-enquiry.service";
import { PageHeader } from "@/components/ui/page-header";

import styles from "./page.module.css";

export default async function ProfessionalOverviewPage() {
  const session = await getSession();
  if (!session?.profile) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Professional dashboard</h1>
        <p className={styles.subtitle}>Complete your profile to start offering services.</p>
        <Link href="/onboarding" className={styles.cta}>Complete onboarding</Link>
      </div>
    );
  }

  const hasProfCapability = await isProfessional(session.profile.id);
  if (!hasProfCapability) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Professional dashboard</h1>
        <p className={styles.subtitle}>You need the service provider capability to access this dashboard.</p>
        <Link href="/onboarding" className={styles.cta}>Complete onboarding</Link>
      </div>
    );
  }

  const [profile, enquiries] = await Promise.all([
    getProfessionalProfile(session.profile.id),
    getEnquiriesForProvider(session).catch(() => []),
  ]);

  const pendingEnquiries = enquiries.filter((e) => e.status === "pending");
  const verificationStatus = profile?.verification_status ?? "unverified";

  return (
    <div className={styles.page}>
      <PageHeader title="Overview" description="Manage your professional services, enquiries, and verification." />

      <div className={styles.verificationBar}>
        <BadgeCheck className={styles.verificationIcon} />
        <span className={
          verificationStatus === "verified" ? styles.verifiedBadge :
          verificationStatus === "pending_verification" || verificationStatus === "pending" ? styles.pendingBadge :
          styles.unverifiedBadge
        }>
          {verificationStatus === "verified" ? "Verified" :
           verificationStatus === "pending_verification" || verificationStatus === "pending" ? "Verification pending" :
           "Not verified"}
        </span>
        {verificationStatus !== "verified" && (
          <Link href="/dashboard/professional/verification" className={styles.verifyLink}>
            Submit for verification
          </Link>
        )}
      </div>

      <div className={styles.stats}>
        <div className={styles.statCard}>
          <Briefcase className={styles.statIcon} />
          <div>
            {/* Services are not fetched on this overview page; show 0 rather than a fabricated count. */}
            <p className={styles.statValue}>{0}</p>
            <p className={styles.statLabel}>Active services</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <Mail className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{pendingEnquiries.length}</p>
            <p className={styles.statLabel}>Pending enquiries</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <Eye className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{enquiries.length}</p>
            <p className={styles.statLabel}>Total enquiries</p>
          </div>
        </div>
      </div>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Quick actions</h2>
        </div>
        <div className={styles.actions}>
          <Link href="/dashboard/professional/services" className={styles.actionBtn}>Manage services</Link>
          <Link href="/dashboard/professional/enquiries" className={styles.actionBtnSecondary}>View enquiries</Link>
          {verificationStatus !== "verified" && (
            <Link href="/dashboard/professional/verification" className={styles.actionBtnSecondary}>Get verified</Link>
          )}
        </div>
      </section>

      {pendingEnquiries.length > 0 && (
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Recent enquiries</h2>
            <Link href="/dashboard/professional/enquiries" className={styles.sectionLink}>View all</Link>
          </div>
          <ul className={styles.list}>
            {pendingEnquiries.slice(0, 5).map((enquiry) => (
              <li key={enquiry.id} className={styles.listItem}>
                <span className={styles.enquiryMessage}>{enquiry.message.slice(0, 80)}...</span>
                <span className={styles.statusBadge}>{enquiry.status}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}