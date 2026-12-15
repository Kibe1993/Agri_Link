import { Users } from "lucide-react";
import { getSession } from "@/services/auth.service";
import { getMyInstitution } from "@/services/institution-profile.service";
import { listMembers } from "@/services/organisation-member.service";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import styles from "./page.module.css";

export default async function InstitutionMembersPage() {
  const session = await getSession();
  if (!session?.profile) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Members</h1>
        <p className={styles.subtitle}>Complete onboarding to manage members.</p>
      </div>
    );
  }

  const institution = await getMyInstitution(session.profile.id);
  if (!institution) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Members</h1>
        <p className={styles.subtitle}>You are not a member of any institution.</p>
      </div>
    );
  }

  const members = await listMembers(institution.id).catch(() => []);

  return (
    <div className={styles.page}>
      <PageHeader title="Members" description="Manage institution members and their roles." />

      <div className={styles.actions}>
        <Button as="link" href={`/api/organisations/${institution.id}/invitations`} variant="primary">
          Invite member
        </Button>
      </div>

      {members.length === 0 ? (
        <EmptyState icon={Users} title="No members" message="Invite members to help manage your institution." />
      ) : (
        <div className={styles.table}>
          <div className={styles.tableHeader}>
            <span className={styles.colProfile}>Profile ID</span>
            <span className={styles.colRole}>Role</span>
            <span className={styles.colStatus}>Status</span>
            <span className={styles.colJoined}>Joined</span>
          </div>
          {members.map((member) => (
            <div key={member.id} className={styles.tableRow}>
              <span className={styles.colProfile}>
                {member.profile_id.slice(0, 8)}...
              </span>
              <span className={styles.colRole}>
                {member.role.replace(/_/g, " ")}
              </span>
              <span className={styles.colStatus}>{member.status}</span>
              <span className={styles.colJoined}>
                {new Date(member.joined_at).toLocaleDateString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}