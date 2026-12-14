"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import styles from "./dashboard-nav.module.css";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export function DashboardNav({ items, heading, variant = "seller" }: { items: NavItem[]; heading: string; variant?: "seller" | "buyer" | "admin" }) {
  const pathname = usePathname();

  return (
    <aside className={`${styles.sidebar} ${variant === "admin" ? styles.sidebarAdmin : ""}`}>
      <div className={styles.brand}>
        <span className={styles.brandMark} />
        <h1 className={styles.heading}>{heading}</h1>
      </div>
      <nav className={styles.nav}>
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`${styles.navLink} ${isActive ? styles.navLinkActive : ""}`}
            >
              <Icon className={styles.navIcon} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <Link href="/marketplace" className={styles.backLink}>
        Back to marketplace
      </Link>
    </aside>
  );
}