import styles from "./loading.module.css";

export default function MarketplaceLoading() {
  return (
    <div className={styles.page}>
      <div className={styles.headerSkeleton} />
      <div className={styles.layout}>
        <div className={styles.sidebarSkeleton} />
        <div className={styles.grid}>
          {Array.from({ length: 9 }, (_, i) => (
            <div key={i} className={styles.cardSkeleton}>
              <div className={styles.imageSkeleton} />
              <div className={styles.lineSkeleton} />
              <div className={styles.lineSkeleton} />
              <div className={styles.lineSkeleton} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}