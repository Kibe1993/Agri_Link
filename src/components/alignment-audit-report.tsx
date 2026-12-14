"use client";

import { useState, useTransition } from "react";
import { RefreshCw, AlertCircle, CheckCircle2, Eye, EyeOff, Wrench, Ban } from "lucide-react";
import type { UiBackendAlignment, UiAlignmentStatus } from "@/types/alignment-audit.types";
import styles from "./alignment-audit-report.module.css";

type Props = {
  initialResults: UiBackendAlignment[];
  runId: string | null;
};

const STATUS_CONFIG: Readonly<Record<UiAlignmentStatus, { label: string; icon: typeof CheckCircle2; className: string }>> = {
  fully_functional: { label: "Functional", icon: CheckCircle2, className: styles.statusFunctional! },
  visually_present_non_functional: { label: "Non-functional", icon: AlertCircle, className: styles.statusNonFunctional! },
  functional_no_ui: { label: "No UI", icon: EyeOff, className: styles.statusNoUi! },
  backend_no_ui: { label: "Backend only", icon: Eye, className: styles.statusBackendOnly! },
  decorative: { label: "Decorative", icon: Ban, className: styles.statusDecorative! },
};

function getStatusConfig(status: UiAlignmentStatus): { label: string; icon: typeof CheckCircle2; className: string } {
  const config = STATUS_CONFIG[status];
  if (!config) return { label: status, icon: AlertCircle, className: styles.statusNonFunctional! };
  return config;
}

export function AlignmentAuditReport({ initialResults, runId }: Props) {
  const [results, setResults] = useState<UiBackendAlignment[]>(initialResults);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleTriggerAudit() {
    startTransition(async () => {
      setError(null);
      try {
        const res = await fetch("/api/admin/audit/alignment", { method: "POST" });
        const json = await res.json();
        if (!json.ok) {
          setError(json.error?.message ?? "Failed to trigger audit");
          return;
        }
        const resultsRes = await fetch(`/api/admin/audit/alignment?run_id=${json.data.auditRunId}`);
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
        <p>Running alignment audit…</p>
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
        <Wrench />
        <p>No audit runs yet. Trigger an audit to begin.</p>
        <button onClick={handleTriggerAudit} className={styles.triggerButton}>Trigger audit</button>
      </div>
    );
  }

  const counts = results.reduce(
    (acc, r) => {
      acc[r.alignmentStatus] = (acc[r.alignmentStatus] ?? 0) + 1;
      return acc;
    },
    {} as Record<UiAlignmentStatus, number>,
  );

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.summary}>
          {Object.entries(counts).map(([status, count]) => {
            const config = getStatusConfig(status as UiAlignmentStatus);
            const Icon = config.icon;
            return (
              <span key={status} className={`${styles.badge} ${config.className}`}>
                <Icon size={14} />
                {config.label}: {count}
              </span>
            );
          })}
        </div>
        <button onClick={handleTriggerAudit} className={styles.triggerButton}>
          <RefreshCw size={16} /> Re-run audit
        </button>
      </div>

      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Control</th>
              <th>Type</th>
              <th>Status</th>
              <th>Backend operation</th>
              <th>Evidence</th>
              <th>Remediation</th>
            </tr>
          </thead>
          <tbody>
            {results.map((row) => {
              const config = getStatusConfig(row.alignmentStatus);
              const Icon = config.icon;
              return (
                <tr key={row.id}>
                  <td className={styles.controlCell}>{row.controlIdentifier}</td>
                  <td>{row.controlType}</td>
                  <td>
                    <span className={`${styles.badge} ${config.className}`}>
                      <Icon size={12} /> {config.label}
                    </span>
                  </td>
                  <td className={styles.mono}>{row.backendOperation ?? "—"}</td>
                  <td className={styles.mono}>{row.evidence}</td>
                  <td>{row.remediationAction ?? "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {runId && <p className={styles.runId}>Run: {runId}</p>}
    </div>
  );
}