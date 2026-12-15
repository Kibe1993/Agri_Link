"use client";

import { type ReactNode } from "react";
import { ProfileSummary } from "@/components/ui/profile-summary";
import { CapabilitySwitcher } from "@/components/capability-switcher";
import { DashboardNav, type NavItem } from "@/components/dashboard-nav";
import type { VerificationStatus, Capability } from "@/types/auth.types";
import styles from "./account-workspace-shell.module.css";

type AccountWorkspaceShellProps = {
  heading: string;
  navItems: NavItem[];
  variant?: "seller" | "buyer" | "admin" | "professional" | "institution";
  profile: {
    name: string;
    avatarUrl?: string | null;
    verificationStatus?: VerificationStatus;
    county?: string | null;
    capabilities?: Capability[];
  };
  activeCapability: Capability | null;
  children: ReactNode;
};

export function AccountWorkspaceShell({
  heading,
  navItems,
  variant = "seller",
  profile,
  activeCapability,
  children,
}: AccountWorkspaceShellProps) {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <ProfileSummary
          name={profile.name}
          avatarUrl={profile.avatarUrl}
          verificationStatus={profile.verificationStatus}
          county={profile.county}
          capabilities={profile.capabilities}
          size="md"
        />
        <CapabilitySwitcher
          capabilities={profile.capabilities ?? []}
          activeCapability={activeCapability}
        />
      </header>
      <div className={styles.body}>
        <DashboardNav items={navItems} heading={heading} variant={variant} />
        <main className={styles.content}>{children}</main>
      </div>
    </div>
  );
}