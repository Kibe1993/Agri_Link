"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  CreditCard,
  Coins,
  Receipt,
  Bookmark,
  MessageSquare,
  Settings,
  ShieldCheck,
} from "lucide-react";
import styles from "./profile-nav.module.css";

type NavItem = {
  label: string;
  icon: typeof LayoutDashboard;
  segment: string;
};

const NAV_ITEMS: NavItem[] = [
  { label: "Overview", icon: LayoutDashboard, segment: "" },
  { label: "Posts", icon: FileText, segment: "posts" },
  { label: "Subscriptions", icon: CreditCard, segment: "subscriptions" },
  { label: "Credits", icon: Coins, segment: "credits" },
  { label: "Payments", icon: Receipt, segment: "payments" },
  { label: "Saved", icon: Bookmark, segment: "saved" },
  { label: "Messages", icon: MessageSquare, segment: "messages" },
  { label: "Settings", icon: Settings, segment: "settings" },
  { label: "Verification", icon: ShieldCheck, segment: "verification" },
];

type ProfileNavProps = {
  username: string;
};

export function ProfileNav({ username }: ProfileNavProps) {
  const pathname = usePathname();
  const basePath = `/profile/${username}`;

  return (
    <nav className={styles.nav} aria-label="Profile sections">
      <ul className={styles.list}>
        {NAV_ITEMS.map((item) => {
          const href = item.segment ? `${basePath}/${item.segment}` : basePath;
          const active = pathname === href || (item.segment && pathname.startsWith(href));
          const Icon = item.icon;
          return (
            <li key={item.segment}>
              <Link
                href={href}
                className={`${styles.link} ${active ? styles.linkActive : ""}`}
                aria-current={active ? "page" : undefined}
              >
                <Icon className={styles.icon} aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}