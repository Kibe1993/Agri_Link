"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

type DashboardNavLinkProps = {
  href: string;
  className?: string;
  activeClassName?: string;
  exact?: boolean;
  children: ReactNode;
};

export function DashboardNavLink({
  href,
  className,
  activeClassName,
  exact = false,
  children,
}: DashboardNavLinkProps) {
  const pathname = usePathname();
  const isActive = pathname === href || (!exact && pathname.startsWith(`${href}/`));

  const classes = [className, isActive ? activeClassName : ""].filter(Boolean).join(" ");

  return (
    <Link
      href={href}
      className={classes}
      aria-current={isActive ? "page" : undefined}
    >
      {children}
    </Link>
  );
}
