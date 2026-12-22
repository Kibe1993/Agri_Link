import styles from "./site-footer.module.css";

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.bottomBar}>
        <p className={styles.disclaimer}>
          Agrilink Kenya is a listing platform. We do not facilitate payments, deliveries, or guarantee transactions. Always meet in a safe public place and verify products before paying.
        </p>
        <span className={styles.copyright}>
          © {new Date().getFullYear()} Agrilink Kenya
        </span>
      </div>
    </footer>
  );
}