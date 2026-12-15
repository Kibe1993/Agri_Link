import { getSession } from "@/services/auth.service";
import { getProfessionalProfile } from "@/services/professional-profile.service";
import { ProfessionalProfileForm } from "@/components/professional/profile-form";
import { PageHeader } from "@/components/ui/page-header";
import styles from "./page.module.css";

export default async function ProfessionalProfilePage() {
  const session = await getSession();
  if (!session?.profile) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Profile</h1>
        <p className={styles.subtitle}>Complete your profile to offer services.</p>
      </div>
    );
  }

  const profile = await getProfessionalProfile(session.profile.id);

  return (
    <div className={styles.page}>
      <PageHeader title="Professional profile" description="Update your professional information and specialisation." />
      <ProfessionalProfileForm initialData={profile} />
    </div>
  );
}