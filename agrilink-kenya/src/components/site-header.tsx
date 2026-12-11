"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, Search, Leaf } from "lucide-react";
import { useAuth, UserButton } from "@clerk/nextjs";
import { MobileNav } from "./mobile-nav";
import styles from "./site-header.module.css";

const NAV_LINKS = [
  { href: "/marketplace", label: "Marketplace" },
  { href: "/buyer-requests", label: "Buyer requests" },
  { href: "/how-it-works", label: "How it works" },
];

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isSignedIn } = useAuth();

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/" className={styles.brand} aria-label="Agrilink Kenya home">
          <span className={styles.brandMark} aria-hidden="true">
            <Leaf className={styles.brandIcon} />
          </span>
          <span className={styles.brandName}>Agrilink</span>
        </Link>

        <nav className={styles.desktopNav} aria-label="Primary">
          {NAV_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className={styles.navLink}>
              {link.label}
            </Link>
          ))}
        </nav>

        <div className={styles.actions}>
          <Link
            href="/marketplace"
            className={styles.searchButton}
            aria-label="Search marketplace"
          >
            <Search className={styles.searchIcon} aria-hidden="true" />
            <span className={styles.searchLabel}>Search</span>
          </Link>
          {isSignedIn ? (
            <UserButton />
          ) : (
            <Link href="/sign-in" className={styles.signInLink}>
              Sign in
            </Link>
          )}
          <Link href="/dashboard/seller/listings/new" className={styles.sellButton}>
            Sell on AgriLink
          </Link>
          <button
            type="button"
            className={styles.menuButton}
            aria-label="Open menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((open) => !open)}
          >
            <Menu aria-hidden="true" />
          </button>
        </div>
      </div>
      <MobileNav open={mobileOpen} onClose={() => setMobileOpen(false)} links={NAV_LINKS} />
    </header>
  );
}