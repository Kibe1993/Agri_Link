import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { LayoutDashboard, ListPlus, PlusCircle, BarChart3, CreditCard, Coins, Bell } from "lucide-react";
import { DashboardNavLink } from "@/components/dashboard-nav-link";
import styles from "./layout.module.css";

const navItems = [
  { href: "/dashboard/seller", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/seller/listings", label: "My listings", icon: ListPlus },
  { href: "/dashboard/sell", label: "Create listing", icon: PlusCircle, exact: true },
  { href: "/dashboard/seller/performance", label: "Performance", icon: BarChart3 },
  { href: "/dashboard/seller/payments", label: "Payments", icon: CreditCard },
  { href: "/dashboard/seller/credits", label: "Listing credits", icon: Coins },
  { href: "/dashboard/seller/notifications", label: "Notifications", icon: Bell },
];

export default async function SellerDashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.userId) redirect("/sign-in");

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <h1 className={styles.heading}>Seller dashboard</h1>
        <nav className={styles.nav} aria-label="Seller dashboard">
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
