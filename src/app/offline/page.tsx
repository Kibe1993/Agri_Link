import Link from "next/link";
import { WifiOff } from "lucide-react";
import styles from "./page.module.css";

export const metadata = {
  title: "Offline",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <div className={styles.page}>
      <div className={styles.iconWrapper} aria-hidden="true">
        <WifiOff size={32} />
      </div>
      <h1 className={styles.title}>You&apos;re offline</h1>
      <p className={styles.text}>
        We couldn&apos;t reach the Agrilink Kenya servers. Some content you&apos;ve
        visited before may still be available, but most features need an internet
        connection.
      </p>
      <Link href="/" className={styles.retry}>
        Try again
      </Link>
    </div>
  );
}