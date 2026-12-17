"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { useAuth } from "@clerk/nextjs";
import { Home, Compass, Plus, User, LogIn, UserPlus } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { routes } from "@/lib/routes";
import styles from "./bottom-nav.module.css";

type Destination = {
  label: string;
  href: string;
  icon: LucideIcon;
  variant: "default" | "prominent";
};

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function BottomNav() {
  const { isSignedIn } = useAuth();
  const pathname = usePathname() ?? "/";
  const router = useRouter();

  const left_destinations: Destination[] = [
    { label: "Home", href: routes.HOME, icon: Home, variant: "default" },
    { label: "Explore", href: routes.EXPLORE, icon: Compass, variant: "default" },
  ];

  const right_destinations: Destination[] = isSignedIn
    ? [
        { label: "Profile", href: "/profile", icon: User, variant: "default" },
      ]
    : [
        { label: "Sign in", href: routes.SIGN_IN, icon: LogIn, variant: "default" },
        { label: "Sign up", href: routes.SIGN_UP, icon: UserPlus, variant: "default" },
      ];

  return (
    <nav className={styles.nav} aria-label="Mobile primary">
      <div className={styles.bar}>
        {left_destinations.map((dest) => (
          <NavDestination key={dest.href} destination={dest} active={isActive(pathname, dest.href)} />
        ))}

        <button
          type="button"
          className={styles.prominentButton}
          aria-label="Create a post"
          onClick={() => router.push(routes.SELLER_SELL)}
        >
          <Plus className={styles.prominentIcon} aria-hidden="true" />
        </button>

        {right_destinations.map((dest) => (
          <NavDestination key={dest.href} destination={dest} active={isActive(pathname, dest.href)} />
        ))}
      </div>
    </nav>
  );
}

function NavDestination({ destination, active }: { destination: Destination; active: boolean }) {
  const Icon = destination.icon;
  return (
    <Link
      href={destination.href}
      className={`${styles.destination} ${active ? styles.destinationActive : ""}`}
      aria-current={active ? "page" : undefined}
      aria-label={destination.label}
    >
      <Icon className={styles.destinationIcon} aria-hidden="true" />
      <span className={styles.destinationLabel}>{destination.label}</span>
    </Link>
  );
}