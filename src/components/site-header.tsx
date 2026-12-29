"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { Menu, Shield, Plus } from "lucide-react";
import { useAuth, useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { MobileNav } from "./mobile-nav";
import { SearchField } from "./ui/search-field";
import { Button } from "./ui/button";
import { ProfileMenu } from "./profile/profile-menu";
import { CreditBalance } from "./credit-balance";
import { NotificationBell } from "./notification-bell";
import { ThemeToggle } from "./theme-toggle";
import { routes } from "@/lib/routes";
import styles from "./site-header.module.css";


type NavLink = { href: string; label: string };

const NAV_LINKS: NavLink[] = [
  { href: routes.EXPLORE, label: "Explore" },
  { href: routes.PRODUCE, label: "Produce" },
  { href: routes.PRODUCTS, label: "Products" },
  { href: "/services", label: "Services" },
  { href: "/finance", label: "Finance" },
  { href: routes.BUYER_REQUESTS, label: "Buyer requests" },
  { href: routes.HOW_IT_WORKS, label: "How it works" },
];

type SiteHeaderProps = {
  profileImageUrl?: string | null;
  username?: string | null;
  fullName?: string | null;
};

export function SiteHeader({ profileImageUrl, username, fullName }: SiteHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");

  const { isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  const router = useRouter();

  const adminRole = user?.publicMetadata?.role as string | undefined;
  const isAdmin = adminRole === "super_admin" || adminRole === "admin" || adminRole === "moderator" || adminRole === "support";
  const authReady = isLoaded && isSignedIn;

  function handleSearchSubmit() {
    if (searchValue.trim()) {
      router.push(`${routes.MARKETPLACE}?q=${encodeURIComponent(searchValue.trim())}`);
    }
  }

  return (
    <header className={styles.header}>
      <div className={styles.topBar}>
        <div className={styles.topInner}>
          <Link href={routes.HOME} className={styles.brand} aria-label="Agrilink Kenya home">
            <Image
              src="/agrilink-logo.png"
              alt="Agrilink"
              width={120}
              height={32}
              priority
              className={styles.brandLogo}
            />
          </Link>

          <div className={styles.searchArea}>
            <SearchField
              value={searchValue}
              onChange={setSearchValue}
              onSubmit={handleSearchSubmit}
              placeholder="Search maize, cattle, tractors, seeds..."
            />
          </div>

          <div className={styles.actions}>
            {authReady ? (
              <>
                {isAdmin && (
                  <Link
                    href="/admin"
                    className={styles.iconLink}
                    aria-label="Admin dashboard"
                    title="Admin dashboard"
                  >
                    <Shield className={styles.iconLinkIcon} aria-hidden="true" />
                  </Link>
                )}
                {username && <CreditBalance username={username} />}
                <NotificationBell />
                <ProfileMenu
                  profileImageUrl={profileImageUrl ?? user?.imageUrl}
                  username={username}
                  fullName={fullName ?? user?.fullName}
                />
              </>
            ) : !isLoaded ? (
              <></>
            ) : (
              <>
                <Link href={routes.SIGN_IN} className={styles.signInLink}>
                  Sign in
                </Link>
                <Button as="link" href={routes.SIGN_UP} variant="secondary" size="sm">
                  Sign up
                </Button>
              </>
            )}
            {authReady && (
              <Button as="link" href={routes.CREATE} variant="primary" size="sm">
                <Plus className={styles.iconLinkIcon} aria-hidden="true" /> Create
              </Button>
            )}
            <ThemeToggle />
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
      </div>

      <div className={styles.categoryBar}>
        <div className={styles.categoryInner}>
          <nav aria-label="Primary">
            {NAV_LINKS.map((link) => (
              <Link key={link.href} href={link.href} className={styles.navLink}>
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>

      <MobileNav open={mobileOpen} onClose={() => setMobileOpen(false)} links={NAV_LINKS} />
    </header>
  );
}