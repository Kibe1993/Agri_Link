import { SiteHeader } from "@/components/site-header";
import { BottomNav } from "@/components/shell/bottom-nav";
import { getSession } from "@/services/auth.service";
import styles from "./layout.module.css";

export default async function ProfileGroupLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  const profileImageUrl = session?.profile?.profile_image_url ?? null;
  const username = session?.profile?.username ?? null;
  const fullName = session?.profile?.full_name ?? null;

  return (
    <div className={styles.shell}>
      <SiteHeader profileImageUrl={profileImageUrl} username={username} fullName={fullName} />
      <main className={styles.container}>{children}</main>
      <BottomNav />
    </div>
  );
}