import { getSession } from "@/services/auth.service";
import { getMyInstitution } from "@/services/institution-profile.service";
import { PageHeader } from "@/components/ui/page-header";
import styles from "./page.module.css";

export default async function InstitutionProfilePage() {
  const session = await getSession();
  if (!session?.profile) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Profile</h1>
        <p className={styles.subtitle}>Complete onboarding to edit your institution profile.</p>
      </div>
    );
  }

  const institution = await getMyInstitution(session.profile.id);
  if (!institution) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Profile</h1>
        <p className={styles.subtitle}>You are not a member of any institution.</p>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <PageHeader title="Profile" description="Edit your institution information." />

      <div className={styles.form}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="name">Institution name</label>
          <input
            id="name"
            name="name"
            className={styles.input}
            defaultValue={institution.name}
            readOnly
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="type">Type</label>
          <input
            id="type"
            className={styles.input}
            defaultValue={institution.organisation_type.replace(/_/g, " ")}
            readOnly
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="description">Description</label>
          <textarea
            id="description"
            className={styles.textarea}
            defaultValue={institution.description ?? ""}
            readOnly
          />
        </div>

        <div className={styles.row}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="email">Email</label>
            <input
              id="email"
              className={styles.input}
              defaultValue={institution.email ?? ""}
              readOnly
            />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="phone">Phone</label>
            <input
              id="phone"
              className={styles.input}
              defaultValue={institution.phone ?? ""}
              readOnly
            />
          </div>
        </div>

        <div className={styles.row}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="website">Website</label>
            <input
              id="website"
              className={styles.input}
              defaultValue={institution.website ?? ""}
              readOnly
            />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="location">Location</label>
            <input
              id="location"
              className={styles.input}
              defaultValue={institution.location_text ?? ""}
              readOnly
            />
          </div>
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="registration">Registration number</label>
          <input
            id="registration"
            className={styles.input}
            defaultValue={institution.registration_number ?? ""}
            readOnly
          />
        </div>

        <div className={styles.note}>
          Profile editing is handled via the institution profile API endpoint.
        </div>
      </div>
    </div>
  );
}