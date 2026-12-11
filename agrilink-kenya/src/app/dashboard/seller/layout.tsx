import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { LayoutDashboard, ListPlus, PlusCircle, BarChart3, CreditCard, Coins, Bell } from "lucide-react";
import styles from "./layout.module.css";

const navItems = [
  { href: "/dashboard/seller", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/seller/listings", label: "My listings", icon: ListPlus },
  { href: "/dashboard/sell", label: "Create listing", icon: PlusCircle },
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