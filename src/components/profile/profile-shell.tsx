"use client";

import { ProfileNav } from "@/components/profile/profile-nav";
import styles from "./profile-shell.module.css";

type ProfileShellProps = {
  username: string;
  viewMode: "owner" | "visitor";
  isOwner: boolean;
  children: React.ReactNode;
};

export function ProfileShell({ username, viewMode, children }: ProfileShellProps) {
  return (
    <div className={styles.shell}>
      {viewMode === "owner" && (
        <aside className={styles.sidebar}>
          <ProfileNav username={username} />
        </aside>
      )}
      <main className={styles.content}>{children}</main>
    </div>
  );
}