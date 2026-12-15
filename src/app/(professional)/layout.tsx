import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { LayoutDashboard, Briefcase, Mail, BadgeCheck, User } from "lucide-react";
import { DashboardNav, type NavItem } from "@/components/dashboard-nav";
import { BottomNav } from "@/components/shell/bottom-nav";
import styles from "./layout.module.css";

const navItems: NavItem[] = [
  { href: "/dashboard/professional", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/professional/services", label: "My services", icon: Briefcase },
  { href: "/dashboard/professional/enquiries", label: "Enquiries", icon: Mail },
  { href: "/dashboard/professional/verification", label: "Verification", icon: BadgeCheck },
  { href: "/dashboard/professional/profile", label: "Profile", icon: User },
];

export default async function ProfessionalLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.userId) redirect("/sign-in");

  return (
    <div className={styles.shell}>
      <DashboardNav items={navItems} heading="Professional dashboard" variant="professional" />
      <div className={styles.content}>{children}</div>
      <BottomNav />
    </div>
  );
}