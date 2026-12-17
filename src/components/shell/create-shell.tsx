"use client";

import { usePathname } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { BottomNav } from "@/components/shell/bottom-nav";
import { CreateShellBar } from "./create-shell-bar";
import { getAvailableActivities, getWorkflow } from "@/services/activity-workflow.service";
import type { PostingActivity } from "@/types/unified-profile.types";
import styles from "./create-shell.module.css";

type CreateShellProps = {
  children: React.ReactNode;
};

const ACTIVITY_VALUES = new Set<PostingActivity>(
  getAvailableActivities().map((workflow) => workflow.activity),
);

export function CreateShell({ children }: CreateShellProps) {
  const pathname = usePathname() ?? "";

  const segments = pathname.split("/").filter(Boolean);
  const activitySegment = segments.length >= 2 && segments[0] === "create" ? segments[1] : null;

  let activityLabel: string | undefined;
  if (activitySegment && ACTIVITY_VALUES.has(activitySegment as PostingActivity)) {
    activityLabel = getWorkflow(activitySegment as PostingActivity).label;
  }

  return (
    <div className={styles.shell}>
      <SiteHeader />
      <CreateShellBar activityLabel={activityLabel} />
      <main className={styles.content}>{children}</main>
      <BottomNav />
    </div>
  );
}