"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, Leaf, Inbox, User, Shield } from "lucide-react";
import { useAuth, useUser, UserButton } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { MobileNav } from "./mobile-nav";
import { SearchField } from "./ui/search-field";
import { Button } from "./ui/button";
import { ListingTypeSelector, type ListingType } from "./posting/listing-type-selector";
import { routes } from "@/lib/routes";
import styles from "./site-header.module.css";

const POST_ROUTES: Record<ListingType, string> = {
  produce: "/dashboard/sell?type=produce",
  products: "/dashboard/sell?type=products",
  services: "/dashboard/professional/services",
  institutional: "/dashboard/institution/offerings",
};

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

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");

  const [selectorOpen, setSelectorOpen] = useState(false);
  const { isSignedIn } = useAuth();
  const { user } = useUser();
  const router = useRouter();

  const adminRole = user?.publicMetadata?.role as string | undefined;
  const isAdmin = adminRole === "super_admin" || adminRole === "admin" || adminRole === "moderator" || adminRole === "support";

  function handleSearchSubmit() {
    if (searchValue.trim()) {
      router.push(`${routes.MARKETPLACE}?q=${encodeURIComponent(searchValue.trim())}`);
    }
  }

  function handleListingTypeSelect(type: ListingType) {
    setSelectorOpen(false);
    router.push(POST_ROUTES[type]);
  }

  return (
    <header className={styles.header}>
      <div className={styles.topBar}>
        <div className={styles.topInner}>
          <Link href={routes.HOME} className={styles.brand} aria-label="Agrilink Kenya home">
            <span className={styles.brandMark} aria-hidden="true">
              <Leaf className={styles.brandIcon} />
            </span>
            <span className={styles.brandName}>Agrilink</span>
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
            {isSignedIn ? (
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
                <Link
                  href="/dashboard/buyer/notifications"
                  className={styles.iconLink}
                  aria-label="Inbox"
                >
                  <Inbox className={styles.iconLinkIcon} aria-hidden="true" />
                </Link>
                <Link
                  href="/dashboard/buyer"
                  className={styles.iconLink}
                  aria-label="Account"
                >
                  <User className={styles.iconLinkIcon} aria-hidden="true" />
                </Link>
                <UserButton />
              </>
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
            <Button
              as="button"
              variant="primary"
              size="sm"
              onClick={() => setSelectorOpen(true)}
            >
              Post
            </Button>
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
      <ListingTypeSelector
        open={selectorOpen}
        onClose={() => setSelectorOpen(false)}
        onSelect={handleListingTypeSelect}
      />
    </header>
  );
}