import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { LayoutDashboard, Users, ListPlus, CreditCard, Tags, ScrollText, Flag } from "lucide-react";
import { DashboardNav, type NavItem } from "@/components/dashboard-nav";
import styles from "./layout.module.css";

export const dynamic = "force-dynamic";

const navItems: NavItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/listings", label: "Listings", icon: ListPlus },
  { href: "/admin/moderation", label: "Moderation", icon: Flag },
  { href: "/admin/payments", label: "Payments", icon: CreditCard },
  { href: "/admin/pricing", label: "Pricing", icon: Tags },
  { href: "/admin/audit", label: "Audit logs", icon: ScrollText },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.userId) redirect("/sign-in");

  const clerkUser = await currentUser();
  const role = (clerkUser?.publicMetadata?.role as string | undefined) ?? null;
  if (role !== "admin" && role !== "moderator") redirect("/dashboard");

  return (
    <div className={styles.shell}>
      <DashboardNav items={navItems} heading="Administration" variant="admin" />
      <div className={styles.content}>{children}</div>
    </div>
  );
}