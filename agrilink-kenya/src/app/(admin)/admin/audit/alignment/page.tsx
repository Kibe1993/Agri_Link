import { getAlignmentResults, getLatestAuditRun } from "@/services/alignment-audit.service";
import { AlignmentAuditReport } from "@/components/alignment-audit-report";
import { PageHeader } from "@/components/ui/page-header";
import styles from "./page.module.css";

export default async function AlignmentAuditPage() {
  const latestRun = await getLatestAuditRun();
  const results = latestRun
    ? await getAlignmentResults(latestRun.runId)
    : [];

  return (
    <div className={styles.page}>
      <PageHeader
        title="UI/Backend Alignment"
        description="Audit every UI control against its backend implementation. No decorative or non-functional elements should remain."
      />
      <AlignmentAuditReport initialResults={results} runId={latestRun?.runId ?? null} />
    </div>
  );
}