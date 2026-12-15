import { redirect } from "next/navigation";
import { LayoutDashboard, FileText, Heart, MessageSquare, Bell, Compass, Bookmark } from "lucide-react";
import { DashboardNav, type NavItem } from "@/components/dashboard-nav";
import { BottomNav } from "@/components/shell/bottom-nav";
import { AccountWorkspaceShell } from "@/components/shell/account-workspace-shell";
import { getSession } from "@/services/auth.service";
import { getCapabilities } from "@/services/capability.service";
import type { Capability } from "@/types/auth.types";
import styles from "./layout.module.css";

const navItems: NavItem[] = [
  { href: "/dashboard/buyer", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/buyer/discovery", label: "Discovery feeds", icon: Compass },
  { href: "/dashboard/buyer/saved-searches", label: "Saved searches", icon: Bookmark },
  { href: "/dashboard/buyer/requests", label: "My requests", icon: FileText },
  { href: "/dashboard/buyer/saved", label: "Saved listings", icon: Heart },
  { href: "/dashboard/buyer/contacted", label: "Contacted sellers", icon: MessageSquare },
  { href: "/dashboard/buyer/notifications", label: "Notifications", icon: Bell },
];

export default async function BuyerLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session?.clerkUserId) redirect("/sign-in");

  if (!session?.profile) {
    return (
      <div className={styles.shell}>
        <DashboardNav items={navItems} heading="Buyer dashboard" variant="buyer" />
        <div className={styles.content}>{children}</div>
        <BottomNav />
      </div>
    );
  }

  const capabilities = await getCapabilities(session.profile.id);
  const activeCapability: Capability | null = "buyer";

  return (
    <>
      <AccountWorkspaceShell
        heading="Buyer dashboard"
        navItems={navItems}
        variant="buyer"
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