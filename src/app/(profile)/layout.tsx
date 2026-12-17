import { SiteHeader } from "@/components/site-header";
import { BottomNav } from "@/components/shell/bottom-nav";
import styles from "./layout.module.css";

export default function ProfileGroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.shell}>
      <SiteHeader />
      <main className={styles.container}>{children}</main>
      <BottomNav />
    </div>
  );
}