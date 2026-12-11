import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { LayoutDashboard, FileText, Heart, MessageSquare, Bell } from "lucide-react";
import { DashboardNavLink } from "@/components/dashboard-nav-link";
import styles from "./layout.module.css";

const navItems = [
  { href: "/dashboard/buyer", label: "Overview", icon: LayoutDashboard, exact: true },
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
        <nav className={styles.nav} aria-label="Buyer dashboard">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <DashboardNavLink
                key={item.href}
                href={item.href}
                className={styles.navLink}
                activeClassName={styles.navLinkActive}
                exact={item.exact}
              >
                <Icon className={styles.navIcon} aria-hidden="true" />
                <span>{item.label}</span>
              </DashboardNavLink>
            );
          })}
        </nav>
      </aside>
      <div className={styles.content}>{children}</div>
    </div>
  );
}
