"use client";

import Link from "next/link";
import { useCallback, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Menu, Search, Sprout } from "lucide-react";
import { MobileNav } from "./mobile-nav";
import styles from "./site-header.module.css";

const NAV_LINKS = [
  { href: "/marketplace", label: "Marketplace" },
  { href: "/#categories", label: "Categories" },
  { href: "/buyer-requests", label: "Buyer requests" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/about", label: "About us" },
];

type SiteHeaderContentProps = {
  isSignedIn: boolean;
  userButton?: ReactNode;
};

export function SiteHeaderContent({ isSignedIn, userButton }: SiteHeaderContentProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const closeMobileNav = useCallback(() => setMobileOpen(false), []);
  const isCurrent = (href: string) => {
    if (href === "/#categories") return pathname === "/";
    if (href === "/marketplace") return pathname.startsWith("/marketplace");
    return pathname === href;
  };

  return (
    <header className={styles.header} data-consumer-shell="true">
      <div className={styles.inner}>
        <Link href="/" className={styles.brand} aria-label="AgriLink Kenya home">
          <Sprout className={styles.brandIcon} aria-hidden="true" />
          <span className={styles.brandName}>AgriLink</span>
        </Link>

        <nav className={styles.desktopNav} aria-label="Primary">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={styles.navLink}
              aria-current={isCurrent(link.href) ? "page" : undefined}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className={styles.actions}>
          <Link
            href="/marketplace"
            className={styles.iconButton}
            aria-label="Search marketplace"
          >
            <Search aria-hidden="true" />
          </Link>
          {isSignedIn && userButton ? (
            userButton
          ) : (
            <Link href="/sign-in" className={styles.signInLink}>
              Sign in
            </Link>
          )}
          <Link href="/dashboard/sell" className={styles.sellButton}>
            Sell on AgriLink
          </Link>
          <button
            type="button"
            className={styles.menuButton}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMobileOpen((open) => !open)}
          >
            <Menu aria-hidden="true" />
          </button>
        </div>
      </div>
      <MobileNav
        id="mobile-navigation"
        open={mobileOpen}
        onClose={closeMobileNav}
        links={NAV_LINKS}
        isSignedIn={isSignedIn}
      />
    </header>
  );
}
