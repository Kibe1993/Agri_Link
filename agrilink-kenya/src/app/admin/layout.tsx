import Link from "next/link";
import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { LayoutDashboard, Users, ListPlus, CreditCard, Tags, ScrollText, Flag, Sprout } from "lucide-react";
import { DashboardNavLink } from "@/components/dashboard-nav-link";
import styles from "./layout.module.css";

export const dynamic = "force-dynamic";

const navItems = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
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
    <div className={styles.shell} data-admin-shell="true">
      <header className={styles.topBar}>
        <Link className={styles.brand} href="/admin" aria-label="AgriLink administration overview">
          <Sprout className={styles.brandIcon} aria-hidden="true" />
          <span>AgriLink</span>
          <span className={styles.brandSuffix}>Admin</span>
        </Link>
        <span className={styles.workspaceLabel}>Operations workspace</span>
      </header>

      <div className={styles.workspace}>
        <aside className={styles.sidebar}>
          <h2 className={styles.heading}>Operations</h2>
          <nav className={styles.nav} aria-label="Administration">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <DashboardNavLink
                  key={item.href}
                  href={item.href}
                  className={styles.navLink}
                  activeClassName={styles.navLinkActive}
                  exact={item.exact}
                >
                  <Icon className={styles.navIcon} aria-hidden="true" />
                  <span>{item.label}</span>
                </DashboardNavLink>
              );
            })}
          </nav>
        </aside>
        <div className={styles.content}>{children}</div>
      </div>
    </div>
  );
}
