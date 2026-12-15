import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { LayoutDashboard, Building2, Mail, BadgeCheck, Users, Settings } from "lucide-react";
import { DashboardNav, type NavItem } from "@/components/dashboard-nav";
import { BottomNav } from "@/components/shell/bottom-nav";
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
  const session = await auth();
  if (!session?.userId) redirect("/sign-in");

  return (
    <div className={styles.shell}>
      <DashboardNav items={navItems} heading="Institution dashboard" variant="institution" />
      <div className={styles.content}>{children}</div>
      <BottomNav />
    </div>
  );
}