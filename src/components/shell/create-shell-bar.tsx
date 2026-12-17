"use client";

import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { routes } from "@/lib/routes";
import styles from "./create-shell-bar.module.css";

type CreateShellBarProps = {
  activityLabel?: string;
};

export function CreateShellBar({ activityLabel }: CreateShellBarProps) {
  const pathname = usePathname() ?? "";
  const router = useRouter();

  const segments = pathname.split("/").filter(Boolean);
  const activitySegment = segments.length >= 2 && segments[0] === "create" ? segments[1] : null;
  const hasActivitySegment = activitySegment !== null && activitySegment !== undefined && activitySegment.length > 0;
  const backTarget = hasActivitySegment ? routes.CREATE : routes.MARKETPLACE;
  const backLabel = hasActivitySegment ? "Back to Create" : "Back to Marketplace";

  return (
    <div className={styles.bar}>
      <button
        type="button"
        className={styles.backButton}
        aria-label={backLabel}
        onClick={() => router.push(backTarget)}
      >
        <ArrowLeft className={styles.backIcon} aria-hidden="true" />
        <span>Back</span>
      </button>

      {activityLabel && (
        <nav className={styles.breadcrumb} aria-label="Breadcrumb">
          <span className={styles.breadcrumbRoot}>Create</span>
          <ChevronRight className={styles.breadcrumbSeparator} aria-hidden="true" />
          <span className={styles.breadcrumbCurrent}>{activityLabel}</span>
        </nav>
      )}
    </div>
  );
}