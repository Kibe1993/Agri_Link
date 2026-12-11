import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { LayoutDashboard, FileText, Heart, MessageSquare, Bell } from "lucide-react";
import styles from "./layout.module.css";

const navItems = [
  { href: "/dashboard/buyer", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/buyer/requests", label: "My requests", icon: FileText },
  { href: "/dashboard/buyer/saved", label: "Saved listings", icon: Heart },
  { href: "/dashboard/buyer/contacted", label: "Contacted sellers", icon: MessageSquare },
  { href: "/dashboard/buyer/notifications", label: "Notifications", icon: Bell },
];

export default async function BuyerDashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.userId) redirect("/sign-in");

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <h1 className={styles.heading}>Buyer dashboard</h1>
        <nav className={styles.nav}>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className={styles.navLink}>
                <Icon className={styles.navIcon} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>
      <div className={styles.content}>{children}</div>
    </div>
  );
}