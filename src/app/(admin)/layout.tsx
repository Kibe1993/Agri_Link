import { redirect } from "next/navigation";
import Link from "next/link";
import { Home } from "lucide-react";
import { DashboardNav, type NavItem } from "@/components/dashboard-nav";
import { BottomNav } from "@/components/shell/bottom-nav";
import { getSession } from "@/services/auth.service";
import { hasPermission } from "@/lib/permissions";
import styles from "./layout.module.css";

export const dynamic = "force-dynamic";

const navItems: NavItem[] = [
  { href: "/admin", label: "Overview", icon: "LayoutDashboard" },
  { href: "/admin/users", label: "Users", icon: "Users" },
  { href: "/admin/listings", label: "Listings", icon: "ListPlus" },
  { href: "/admin/moderation", label: "Moderation", icon: "Flag" },
  { href: "/admin/comments/reports", label: "Comment reports", icon: "MessageSquareWarning" },
  { href: "/admin/services", label: "Service offerings", icon: "Briefcase" },
  { href: "/admin/institutional-offerings", label: "Institutional offerings", icon: "Landmark" },
  { href: "/admin/organisations", label: "Organisations", icon: "Building2" },
  { href: "/admin/verification", label: "Verification", icon: "BadgeCheck" },
  { href: "/admin/reports", label: "Reports", icon: "FileWarning" },
  { href: "/admin/tickets", label: "Support tickets", icon: "LifeBuoy" },
  { href: "/admin/payments", label: "Payments", icon: "CreditCard" },
  { href: "/admin/subscriptions", label: "Subscriptions & credits", icon: "Package" },
  { href: "/admin/credit-packages", label: "Credit packages", icon: "Package" },
  { href: "/admin/pricing", label: "Pricing", icon: "Tags" },
  { href: "/admin/pricing-brackets", label: "Pricing brackets", icon: "Tags" },
  { href: "/admin/category-mappings", label: "Category mappings", icon: "Link2" },
  { href: "/admin/token-rates", label: "Token rates", icon: "Coins" },
  { href: "/admin/analytics", label: "Analytics", icon: "BarChart3" },
  { href: "/admin/category-relationships", label: "Category relationships", icon: "GitBranch" },
  { href: "/admin/recommendation-weights", label: "Recommendation weights", icon: "Sliders" },
  { href: "/admin/geo", label: "Geo management", icon: "Globe" },
  { href: "/admin/audit", label: "Audit logs", icon: "ScrollText" },
  { href: "/admin/audit/alignment", label: "Alignment audit", icon: "ClipboardCheck" },
  { href: "/admin/audit/integration", label: "Integration audit", icon: "ShieldCheck" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  if (!hasPermission(session, "admin:overview:read") && !hasPermission(session, "moderation:queue:read")) {
    redirect("/dashboard");
  }

  return (
    <div className={styles.shell}>
      <DashboardNav items={navItems} heading="Administration" variant="admin" />
      <div className={styles.content}>
        <div className={styles.topBar}>
          <Link href="/" className={styles.homeButton}>
            <Home className={styles.homeIcon} aria-hidden="true" />
            <span>Home</span>
          </Link>
        </div>
        {children}
      </div>
      <BottomNav />
    </div>
  );
}