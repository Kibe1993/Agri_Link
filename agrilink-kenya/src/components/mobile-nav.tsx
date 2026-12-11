"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import styles from "./mobile-nav.module.css";

type NavLink = { href: string; label: string };

type MobileNavProps = {
  id: string;
  open: boolean;
  onClose: () => void;
  links: NavLink[];
  isSignedIn: boolean;
};

export function MobileNav({ id, open, onClose, links, isSignedIn }: MobileNavProps) {
  const pathname = usePathname();
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== "Tab") return;
      const focusable = drawerRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;

      const first = focusable.item(0);
      const last = focusable.item(focusable.length - 1);
      if (!first || !last) return;
      const active = document.activeElement;

      if (event.shiftKey && (active === first || !drawerRef.current?.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !drawerRef.current?.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  const isCurrent = (href: string) => {
    if (href === "/#categories") return pathname === "/";
    if (href === "/marketplace") return pathname.startsWith("/marketplace");
    return pathname === href;
  };

  return (
    <div className={styles.overlay}>
      <button
        type="button"
        className={styles.backdrop}
        aria-label="Close menu"
        tabIndex={-1}
        onClick={onClose}
      />
      <div
        ref={drawerRef}
        id={id}
        className={styles.drawer}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
      >
        <div className={styles.drawerHeader}>
          <span id={`${id}-title`} className={styles.drawerTitle}>Menu</span>
          <button
            ref={closeButtonRef}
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
              aria-current={isCurrent(link.href) ? "page" : undefined}
              onClick={onClose}
            >
              {link.label}
            </Link>
          ))}
          {!isSignedIn && (
            <>
              <Link href="/sign-in" className={styles.drawerLink} onClick={onClose}>
                Sign in
              </Link>
              <Link href="/sign-up" className={styles.drawerLink} onClick={onClose}>
                Create account
              </Link>
            </>
          )}
          <Link href="/dashboard/sell" className={styles.drawerSellLink} onClick={onClose}>
            Sell on AgriLink
          </Link>
        </nav>
      </div>
    </div>
  );
}
