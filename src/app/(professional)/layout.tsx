import { redirect } from "next/navigation";
import { LayoutDashboard, Briefcase, Mail, BadgeCheck, User } from "lucide-react";
import { DashboardNav, type NavItem } from "@/components/dashboard-nav";
import { BottomNav } from "@/components/shell/bottom-nav";
import { AccountWorkspaceShell } from "@/components/shell/account-workspace-shell";
import { getSession } from "@/services/auth.service";
import { getCapabilities } from "@/services/capability.service";
import type { Capability } from "@/types/auth.types";
import styles from "./layout.module.css";

const navItems: NavItem[] = [
  { href: "/dashboard/professional", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/professional/services", label: "My services", icon: Briefcase },
  { href: "/dashboard/professional/enquiries", label: "Enquiries", icon: Mail },
  { href: "/dashboard/professional/verification", label: "Verification", icon: BadgeCheck },
  { href: "/dashboard/professional/profile", label: "Profile", icon: User },
];

export default async function ProfessionalLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session?.clerkUserId) redirect("/sign-in");

  if (!session?.profile) {
    return (
      <div className={styles.shell}>
        <DashboardNav items={navItems} heading="Professional dashboard" variant="professional" />
        <div className={styles.content}>{children}</div>
        <BottomNav />
      </div>
    );
  }

  const capabilities = await getCapabilities(session.profile.id);
  const activeCapability: Capability | null = "service_provider";

  return (
    <>
      <AccountWorkspaceShell
        heading="Professional dashboard"
        navItems={navItems}
        variant="professional"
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