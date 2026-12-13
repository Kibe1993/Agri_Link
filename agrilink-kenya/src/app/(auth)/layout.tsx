import Link from "next/link";
import { Leaf } from "lucide-react";
import styles from "./layout.module.css";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.shell}>
      <Link href="/" className={styles.brand} aria-label="Agrilink Kenya home">
        <span className={styles.brandMark} aria-hidden="true">
          <Leaf className={styles.brandIcon} />
        </span>
        <span className={styles.brandName}>Agrilink</span>
      </Link>
      <main className={styles.main}>{children}</main>
    </div>
  );
}