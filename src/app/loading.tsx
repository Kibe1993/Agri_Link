import styles from "./loading.module.css";

export default function Loading() {
  return (
    <div className={styles.container} aria-busy="true" aria-live="polite">
      <span className={styles.srOnly}>Loading content…</span>
      <div className={styles.skeletonBlock} />
      <div className={styles.skeletonGrid}>
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className={styles.skeletonCard}>
            <div className={styles.skeletonImage} />
            <div className={styles.skeletonLine} />
            <div className={styles.skeletonLineShort} />
          </div>
        ))}
      </div>
    </div>
  );
}