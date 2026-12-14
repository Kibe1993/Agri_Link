"use client";

import { useState, useTransition } from "react";
import { RefreshCw, AlertCircle, CheckCircle2, XCircle, AlertTriangle, ShieldCheck } from "lucide-react";
import type { IntegrationAuditResult, AuditPersona, AuditPassStatus } from "@/types/integration-audit.types";
import styles from "./integration-audit-report.module.css";

type Props = {
  initialResults: IntegrationAuditResult[];
  runId: string | null;
};

const STATUS_CONFIG: Readonly<Record<AuditPassStatus, { label: string; icon: typeof CheckCircle2; className: string }>> = {
  pass: { label: "Pass", icon: CheckCircle2, className: styles.statusPass! },
  fail: { label: "Fail", icon: XCircle, className: styles.statusFail! },
  partial: { label: "Partial", icon: AlertTriangle, className: styles.statusPartial! },
};

const PERSONA_LABELS: Readonly<Record<AuditPersona, string>> = {
  buyer: "Buyer",
  seller: "Seller",
  administrator: "Administrator",
};

function getStatusConfig(status: AuditPassStatus): { label: string; icon: typeof CheckCircle2; className: string } {
  const config = STATUS_CONFIG[status];
  if (!config) return { label: status, icon: AlertCircle, className: styles.statusPartial! };
  return config;
}

export function IntegrationAuditReport({ initialResults, runId }: Props) {
  const [results, setResults] = useState<IntegrationAuditResult[]>(initialResults);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleTriggerAudit() {
    startTransition(async () => {
      setError(null);
      try {
        const res = await fetch("/api/admin/audit/integration", { method: "POST" });
        const json = await res.json();
        if (!json.ok) {
          setError(json.error?.message ?? "Failed to trigger audit");
          return;
        }
        const resultsRes = await fetch(`/api/admin/audit/integration?run_id=${json.data.auditRunId}`);
        const resultsJson = await resultsRes.json();
        if (resultsJson.ok) {
          setResults(resultsJson.data);
        }
      } catch {
        setError("Network error — please retry");
      }
    });
  }

  if (isPending) {
    return (
      <div className={styles.loading}>
        <RefreshCw className={styles.spinner} />
        <p>Running integration audit…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.error}>
        <AlertCircle />
        <p>{error}</p>
        <button onClick={() => setError(null)} className={styles.retryButton}>Dismiss</button>
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className={styles.empty}>
        <ShieldCheck />
        <p>No audit runs yet. Trigger an audit to begin.</p>
        <button onClick={handleTriggerAudit} className={styles.triggerButton}>Trigger audit</button>
      </div>
    );
  }

  const passed = results.filter((r) => r.passStatus === "pass").length;
  const failed = results.filter((r) => r.passStatus === "fail").length;
  const partial = results.filter((r) => r.passStatus === "partial").length;

  const byPersona = results.reduce(
    (acc, r) => {
      const key = r.persona;
      if (!acc[key]) acc[key] = [];
      acc[key]!.push(r);
      return acc;
    },
    {} as Record<AuditPersona, IntegrationAuditResult[]>,
  );

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.summary}>
          <span className={`${styles.badge} ${styles.statusPass!}`}>
            <CheckCircle2 size={14} /> Passed: {passed}
          </span>
          <span className={`${styles.badge} ${styles.statusFail!}`}>
            <XCircle size={14} /> Failed: {failed}
          </span>
          <span className={`${styles.badge} ${styles.statusPartial!}`}>
            <AlertTriangle size={14} /> Partial: {partial}
          </span>
          <span className={styles.badge}>
            Total: {results.length}
          </span>
        </div>
        <button onClick={handleTriggerAudit} className={styles.triggerButton}>
          <RefreshCw size={16} /> Re-run audit
        </button>
      </div>

      {(Object.keys(byPersona) as AuditPersona[]).map((persona) => {
        const personaResults = byPersona[persona] ?? [];
        if (personaResults.length === 0) return null;
        return (
          <div key={persona} className={styles.personaSection}>
            <h2 className={styles.personaTitle}>{PERSONA_LABELS[persona]}</h2>
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Workflow</th>
                    <th>Status</th>
                    <th>Failure point</th>
                    <th>Failure reason</th>
                    <th>Verified at</th>
                  </tr>
                </thead>
                <tbody>
                  {personaResults.map((row) => {
                    const config = getStatusConfig(row.passStatus);
                    const Icon = config.icon;
                    return (
                      <tr key={row.id}>
                        <td className={styles.workflowCell}>{row.workflowName}</td>
                        <td>
                          <span className={`${styles.badge} ${config.className}`}>
                            <Icon size={12} /> {config.label}
                          </span>
                        </td>
                        <td className={styles.mono}>{row.failurePoint ?? "—"}</td>
                        <td className={styles.mono}>{row.failureReason ?? "—"}</td>
                        <td className={styles.mono}>{new Date(row.verifiedAt).toLocaleString()}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}

      {runId && <p className={styles.runId}>Run: {runId}</p>}
    </div>
  );
}