import { redirect } from "next/navigation";
import { LayoutDashboard, Building2, Mail, BadgeCheck, Users, Settings } from "lucide-react";
import { DashboardNav, type NavItem } from "@/components/dashboard-nav";
import { BottomNav } from "@/components/shell/bottom-nav";
import { AccountWorkspaceShell } from "@/components/shell/account-workspace-shell";
import { getSession } from "@/services/auth.service";
import { getCapabilities } from "@/services/capability.service";
import type { Capability } from "@/types/auth.types";
import styles from "./layout.module.css";

const navItems: NavItem[] = [
  { href: "/dashboard/institution", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/institution/offerings", label: "Offerings", icon: Building2 },
  { href: "/dashboard/institution/enquiries", label: "Enquiries", icon: Mail },
  { href: "/dashboard/institution/verification", label: "Verification", icon: BadgeCheck },
  { href: "/dashboard/institution/members", label: "Members", icon: Users },
  { href: "/dashboard/institution/profile", label: "Profile", icon: Settings },
];

export default async function InstitutionLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session?.clerkUserId) redirect("/sign-in");

  if (!session?.profile) {
    return (
      <div className={styles.shell}>
        <DashboardNav items={navItems} heading="Institution dashboard" variant="institution" />
        <div className={styles.content}>{children}</div>
        <BottomNav />
      </div>
    );
  }

  const capabilities = await getCapabilities(session.profile.id);
  const activeCapability: Capability | null = "institution_representative";

  return (
    <>
      <AccountWorkspaceShell
        heading="Institution dashboard"
        navItems={navItems}
        variant="institution"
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