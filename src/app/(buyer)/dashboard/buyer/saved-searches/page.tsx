import { getSession } from "@/services/auth.service";
import { getSavedSearches } from "@/services/saved-search.service";
import { SavedSearchList } from "@/components/saved-search-list";
import { SavedSearchForm } from "@/components/saved-search-form";
import styles from "./page.module.css";

export default async function SavedSearchesPage() {
  const session = await getSession();
  if (!session?.profile) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Saved searches</h1>
        <p className={styles.subtitle}>Sign in and complete your profile to save searches.</p>
      </div>
    );
  }

  const savedSearches = await getSavedSearches(session);

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Saved searches</h1>
      <p className={styles.subtitle}>
        Get alerts when new listings match your search criteria.
      </p>

      <section className={styles.createSection}>
        <h2 className={styles.sectionTitle}>Save a new search</h2>
        <SavedSearchForm />
      </section>

      <section className={styles.listSection}>
        <h2 className={styles.sectionTitle}>Your saved searches</h2>
        <SavedSearchList searches={savedSearches} />
      </section>
    </div>
  );
}