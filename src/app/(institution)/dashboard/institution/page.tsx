import Link from "next/link";
import { Building2, Mail, BadgeCheck, Users, Eye } from "lucide-react";
import { getSession } from "@/services/auth.service";
import { getMyInstitution } from "@/services/institution-profile.service";
import { getMyInstitutionalOfferings } from "@/services/institutional-offering.service";
import { getMyInstitutionalEnquiries } from "@/services/institutional-enquiry.service";
import { listMembers } from "@/services/organisation-member.service";
import { PageHeader } from "@/components/ui/page-header";
import styles from "./page.module.css";

export default async function InstitutionOverviewPage() {
  const session = await getSession();
  if (!session?.profile) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Institution dashboard</h1>
        <p className={styles.subtitle}>Complete onboarding to manage your institution.</p>
        <Link href="/onboarding" className={styles.cta}>Complete onboarding</Link>
      </div>
    );
  }

  const institution = await getMyInstitution(session.profile.id);
  if (!institution) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Institution dashboard</h1>
        <p className={styles.subtitle}>You are not a member of any institution.</p>
        <Link href="/onboarding" className={styles.cta}>Register an institution</Link>
      </div>
    );
  }

  const [offeringsResult, enquiries, members] = await Promise.all([
    getMyInstitutionalOfferings(session).catch(() => ({ organisation: null, offerings: [] })),
    getMyInstitutionalEnquiries(session).catch(() => []),
    listMembers(institution.id).catch(() => []),
  ]);

  const offerings = offeringsResult.offerings ?? [];
  const activeOfferings = offerings.filter((o) => o.status === "active");
  const pendingEnquiries = enquiries.filter((e) => e.status === "pending");
  const verificationStatus = institution.verification_status ?? "unverified";

  return (
    <div className={styles.page}>
      <PageHeader title="Overview" description={`Managing ${institution.name}`} />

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
          <Link href="/dashboard/institution/verification" className={styles.verifyLink}>
            Submit for verification
          </Link>
        )}
      </div>

      <div className={styles.stats}>
        <div className={styles.statCard}>
          <Building2 className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{activeOfferings.length}</p>
            <p className={styles.statLabel}>Active offerings</p>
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
          <Users className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{members.length}</p>
            <p className={styles.statLabel}>Members</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <Eye className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{offerings.length}</p>
            <p className={styles.statLabel}>Total offerings</p>
          </div>
        </div>
      </div>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Quick actions</h2>
        </div>
        <div className={styles.actions}>
          <Link href="/dashboard/institution/offerings" className={styles.actionBtn}>Manage offerings</Link>
          <Link href="/dashboard/institution/enquiries" className={styles.actionBtnSecondary}>View enquiries</Link>
          <Link href="/dashboard/institution/members" className={styles.actionBtnSecondary}>Manage members</Link>
          {verificationStatus !== "verified" && (
            <Link href="/dashboard/institution/verification" className={styles.actionBtnSecondary}>Get verified</Link>
          )}
        </div>
      </section>

      {pendingEnquiries.length > 0 && (
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Recent enquiries</h2>
            <Link href="/dashboard/institution/enquiries" className={styles.sectionLink}>View all</Link>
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