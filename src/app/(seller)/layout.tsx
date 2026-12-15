import { redirect } from "next/navigation";
import { LayoutDashboard, ListPlus, PlusCircle, BarChart3, CreditCard, Coins, Bell } from "lucide-react";
import { DashboardNav, type NavItem } from "@/components/dashboard-nav";
import { BottomNav } from "@/components/shell/bottom-nav";
import { AccountWorkspaceShell } from "@/components/shell/account-workspace-shell";
import { getSession } from "@/services/auth.service";
import { getCapabilities } from "@/services/capability.service";
import type { Capability } from "@/types/auth.types";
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
  const session = await getSession();
  if (!session?.clerkUserId) redirect("/sign-in");

  if (!session?.profile) {
    return (
      <div className={styles.shell}>
        <DashboardNav items={navItems} heading="Seller dashboard" variant="seller" />
        <div className={styles.content}>{children}</div>
        <BottomNav />
      </div>
    );
  }

  const capabilities = await getCapabilities(session.profile.id);
  const activeCapability: Capability | null =
    session.profile.account_type === "business" ? "business_seller" : "individual_seller";

  return (
    <>
      <AccountWorkspaceShell
        heading="Seller dashboard"
        navItems={navItems}
        variant="seller"
        profile={{
          name: session.profile.full_name ?? "User",
          avatarUrl: session.profile.profile_image_url,
          capabilities,
        }}
        activeCapability={activeCapability}
      >
        {children}
      </AccountWorkspaceShell>
      <BottomNav />
    </>
  );
}