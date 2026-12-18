"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { User, LogOut, Settings, ChevronDown } from "lucide-react";
import { useClerk } from "@clerk/nextjs";
import styles from "./profile-menu.module.css";

type ProfileMenuProps = {
  profileImageUrl?: string | null;
  username?: string | null;
  fullName?: string | null;
};

export function ProfileMenu({ profileImageUrl, username, fullName }: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { signOut } = useClerk();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function handleSignOut() {
    setOpen(false);
    void signOut({ redirectUrl: "/" });
  }

  const settingsHref = username ? `/profile/${username}/settings` : "/profile";
  const profileHref = username ? `/profile/${username}` : "/profile";
  const displayName = fullName ?? "Profile";

  return (
    <div className={styles.container} ref={menuRef}>
      <button
        type="button"
        className={styles.trigger}
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Account menu"
        aria-expanded={open}
      >
        {profileImageUrl ? (
          <Image
            className={styles.avatar}
            src={profileImageUrl}
            alt={displayName}
            width={32}
            height={32}
          />
        ) : (
          <User className={styles.avatarIcon} aria-hidden="true" />
        )}
        <ChevronDown className={styles.chevron} aria-hidden="true" />
      </button>

      {open && (
        <div className={styles.dropdown} role="menu">
          <div className={styles.header}>
            <span className={styles.name}>{displayName}</span>
            {username && <span className={styles.username}>@{username}</span>}
          </div>
          <Link href={profileHref} className={styles.menuItem} onClick={() => setOpen(false)}>
            <User className={styles.menuIcon} aria-hidden="true" />
            <span>Profile</span>
          </Link>
          <Link href={settingsHref} className={styles.menuItem} onClick={() => setOpen(false)}>
            <Settings className={styles.menuIcon} aria-hidden="true" />
            <span>Settings</span>
          </Link>
          <div className={styles.divider} />
          <button type="button" className={styles.signOutButton} onClick={handleSignOut}>
            <LogOut className={styles.menuIcon} aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      )}
    </div>
  );
}