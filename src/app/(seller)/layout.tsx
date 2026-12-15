import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { LayoutDashboard, ListPlus, PlusCircle, BarChart3, CreditCard, Coins, Bell } from "lucide-react";
import { DashboardNav, type NavItem } from "@/components/dashboard-nav";
import { BottomNav } from "@/components/shell/bottom-nav";
import styles from "./layout.module.css";

const navItems: NavItem[] = [
  { href: "/dashboard/seller", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/seller/listings", label: "My listings", icon: ListPlus },
  { href: "/dashboard/sell", label: "Create listing", icon: PlusCircle },
  { href: "/dashboard/seller/performance", label: "Performance", icon: BarChart3 },
  { href: "/dashboard/seller/payments", label: "Payments", icon: CreditCard },
  { href: "/dashboard/seller/credits", label: "Listing credits", icon: Coins },
  { href: "/dashboard/seller/notifications", label: "Notifications", icon: Bell },
];

export default async function SellerLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.userId) redirect("/sign-in");

  return (
    <div className={styles.shell}>
      <DashboardNav items={navItems} heading="Seller dashboard" variant="seller" />
      <div className={styles.content}>{children}</div>
      <BottomNav />
    </div>
  );
}