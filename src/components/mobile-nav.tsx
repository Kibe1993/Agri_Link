"use client";

import Link from "next/link";
import { useEffect } from "react";
import { X } from "lucide-react";
import { routes } from "@/lib/routes";
import styles from "./mobile-nav.module.css";

type NavLink = { href: string; label: string };

type MobileNavProps = {
  open: boolean;
  onClose: () => void;
  links: NavLink[];
};

export function MobileNav({ open, onClose, links }: MobileNavProps) {
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    document.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape") onClose();
      },
      { signal: controller.signal },
    );
    return () => controller.abort();
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-label="Menu">
      <div className={styles.drawer}>
        <div className={styles.drawerHeader}>
          <span className={styles.drawerTitle}>Menu</span>
          <button
            type="button"
            className={styles.closeButton}
            aria-label="Close menu"
            onClick={onClose}
          >
            <X aria-hidden="true" />
          </button>
        </div>
        <nav className={styles.drawerNav} aria-label="Mobile primary">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={styles.drawerLink}
              onClick={onClose}
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/sign-in"
            className={styles.drawerLink}
            onClick={onClose}
          >
            Sign in
          </Link>
          <Link
            href="/sign-up"
            className={styles.drawerLink}
            onClick={onClose}
          >
            Create account
          </Link>
          <Link
            href={routes.SELLER_SELL}
            className={styles.drawerSellLink}
            onClick={onClose}
          >
            Sell your products
          </Link>
        </nav>
      </div>
      <button
        type="button"
        className={styles.backdrop}
        aria-label="Close menu"
        onClick={onClose}
      />
    </div>
  );
}