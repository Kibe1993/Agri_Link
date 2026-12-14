import { getAuditResults, getLatestAuditRun } from "@/services/integration-audit.service";
import { IntegrationAuditReport } from "@/components/integration-audit-report";
import { PageHeader } from "@/components/ui/page-header";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function IntegrationAuditPage() {
  const latestRun = await getLatestAuditRun();
  const results = latestRun
    ? await getAuditResults(latestRun.runId)
    : [];

  return (
    <div className={styles.page}>
      <PageHeader
        title="Integration Audit"
        description="End-to-end verification across buyer, seller, and administrator personas. All workflows must pass for production readiness."
      />
      <IntegrationAuditReport initialResults={results} runId={latestRun?.runId ?? null} />
    </div>
  );
}