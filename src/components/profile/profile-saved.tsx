import styles from "./profile-saved.module.css";
import type { UnifiedSavedItems } from "@/services/saved-items.service";

export function ProfileSaved({ saved }: { saved: UnifiedSavedItems }) {
  const hasItems = saved.listings.length > 0 || saved.sellers.length > 0;
  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Saved</h1>
      {!hasItems ? (
        <p className={styles.empty}>No saved items yet.</p>
      ) : (
        <>
          {saved.sellers.length > 0 && (
            <section>
              <h2 className={styles.sectionTitle}>Saved sellers</h2>
              <ul className={styles.list}>
                {saved.sellers.map((s) => (
                  <li key={s.id} className={styles.row}>Seller: {s.seller_profile_id}</li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}