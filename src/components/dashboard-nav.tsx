"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  ListPlus,
  Flag,
  Briefcase,
  Landmark,
  Building2,
  BadgeCheck,
  FileWarning,
  LifeBuoy,
  CreditCard,
  Package,
  Tags,
  BarChart3,
  GitBranch,
  Sliders,
  Globe,
  ScrollText,
  ClipboardCheck,
  ShieldCheck,
  Mail,
  Settings,
  User,
  FileText,
  Heart,
  MessageSquare,
  Bell,
  Compass,
  Bookmark,
  PlusCircle,
  Coins,
  MoreHorizontal,
  Link2,
  type LucideIcon,
} from "lucide-react";
import { Tabs } from "@/components/ui/tabs";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import styles from "./dashboard-nav.module.css";

const iconMap: Record<string, LucideIcon> = {
  LayoutDashboard,
  Users,
  ListPlus,
  Flag,
  Briefcase,
  Landmark,
  Building2,
  BadgeCheck,
  FileWarning,
  LifeBuoy,
  CreditCard,
  Package,
  Tags,
  BarChart3,
  GitBranch,
  Sliders,
  Globe,
  ScrollText,
  ClipboardCheck,
  ShieldCheck,
  Mail,
  Settings,
  User,
  FileText,
  Heart,
  MessageSquare,
  Bell,
  Compass,
  Bookmark,
  PlusCircle,
  Coins,
  Link2,
};

export type NavItem = {
  href: string;
  label: string;
  icon: string;
};

type DashboardNavVariant = "seller" | "buyer" | "admin" | "professional" | "institution" | "compact";

export function DashboardNav({
  items,
  heading,
  variant = "seller",
}: {
  items: NavItem[];
  heading: string;
  variant?: DashboardNavVariant;
}) {
  const pathname = usePathname() ?? "/";
  const [moreOpen, setMoreOpen] = useState(false);

  const isActive = (href: string): boolean => {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const activeItem = items.find((item) => isActive(item.href));
  const activeId = activeItem?.href ?? items[0]?.href ?? "";

  const tabItems = items.map((item) => ({ id: item.href, label: item.label }));

  return (
    <>
      <aside
        className={`${styles.sidebar} ${variant === "admin" ? styles.sidebarAdmin : ""} ${variant === "compact" ? styles.sidebarCompact : ""}`}
      >
        <div className={styles.brand}>
          <span className={styles.brandMark} />
          <h1 className={styles.heading}>{heading}</h1>
        </div>
        <nav className={styles.nav}>
          {items.map((item) => {
            const Icon = iconMap[item.icon] ?? LayoutDashboard;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.navLink} ${active ? styles.navLinkActive : ""}`}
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

      <div className={styles.mobileNav}>
        <Tabs
          tabs={tabItems}
          activeId={activeId}
          onChange={() => {}}
          variant="pills"
          ariaLabel={`${heading} sections`}
        />
        <button
          type="button"
          className={styles.moreButton}
          onClick={() => setMoreOpen(true)}
          aria-label="More navigation options"
        >
          <MoreHorizontal className={styles.moreIcon} aria-hidden="true" />
        </button>
      </div>

      <BottomSheet
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        title={heading}
      >
        <nav className={styles.sheetNav}>
          {items.map((item) => {
            const Icon = iconMap[item.icon] ?? LayoutDashboard;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.sheetLink} ${active ? styles.sheetLinkActive : ""}`}
                onClick={() => setMoreOpen(false)}
              >
                <Icon className={styles.sheetIcon} />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <Link
            href="/marketplace"
            className={styles.sheetLink}
            onClick={() => setMoreOpen(false)}
          >
            <span>Back to marketplace</span>
          </Link>
        </nav>
      </BottomSheet>
    </>
  );
}