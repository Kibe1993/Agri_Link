import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { logInfo, logError } from "@/lib/logger";
import type {
  UiBackendAlignment,
  AlignmentAuditRun,
  AlignmentSummary,
  UiAlignmentStatus,
  UiControlType,
} from "@/types/alignment-audit.types";

type AuditFinding = {
  controlIdentifier: string;
  controlType: UiControlType;
  alignmentStatus: UiAlignmentStatus;
  backendOperation: string | null;
  evidence: string;
  remediationAction: string | null;
};

export async function triggerAlignmentAudit(
  findings: AuditFinding[],
  correlationId?: string,
): Promise<string> {
  logInfo("alignment.audit.started", { count: findings.length }, correlationId);

  const supabase = await getSupabaseServiceRole();
  const auditRunId = crypto.randomUUID();

  if (findings.length === 0) {
    logInfo("alignment.audit.completed", { runId: auditRunId, count: 0 }, correlationId);
    return auditRunId;
  }

  const rows = findings.map((f) => ({
    control_identifier: f.controlIdentifier,
    control_type: f.controlType,
    alignment_status: f.alignmentStatus,
    backend_operation: f.backendOperation,
    evidence: f.evidence,
    remediation_action: f.remediationAction,
    audit_run_id: auditRunId,
  }));

  const { error } = await supabase.from("ui_backend_alignment").insert(rows);

  if (error) {
    logError(
      "alignment.audit.persist_failed",
      { runId: auditRunId, error: error.message },
      correlationId,
    );
    throw new Error(`Failed to persist audit results: ${error.message}`);
  }

  logInfo(
    "alignment.audit.completed",
    { runId: auditRunId, count: findings.length },
    correlationId,
  );

  return auditRunId;
}

export async function getAlignmentResults(
  runId: string,
  statusFilter?: UiAlignmentStatus,
  limit = 500,
): Promise<UiBackendAlignment[]> {
  const supabase = await getSupabaseServiceRole();
  let query = supabase
    .from("ui_backend_alignment")
    .select("*")
    .eq("audit_run_id", runId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (statusFilter) {
    query = query.eq("alignment_status", statusFilter);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`Failed to fetch alignment results: ${error.message}`);
  }

  return (data ?? []).map(mapRowToDomain);
}

export async function getAlignmentSummary(): Promise<AlignmentSummary> {
  const supabase = await getSupabaseServiceRole();

  const { data, error } = await supabase
    .from("ui_backend_alignment")
    .select("alignment_status, audit_run_id, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch alignment summary: ${error.message}`);
  }

  const emptyCounts: Record<UiAlignmentStatus, number> = {
    fully_functional: 0,
    visually_present_non_functional: 0,
    functional_no_ui: 0,
    backend_no_ui: 0,
    decorative: 0,
  };

  if (!data || data.length === 0) {
    return {
      byStatus: emptyCounts,
      total: 0,
      lastRunId: null,
      lastRunAt: null,
    };
  }

  const lastRunId = data[0]!.audit_run_id;
  const lastRunAt = data[0]!.created_at;

  const byStatus = { ...emptyCounts };
  for (const row of data) {
    if (row.audit_run_id === lastRunId) {
      byStatus[row.alignment_status as UiAlignmentStatus] += 1;
    }
  }

  const total = Object.values(byStatus).reduce((sum, n) => sum + n, 0);

  return { byStatus, total, lastRunId, lastRunAt };
}

export async function getLatestAuditRun(): Promise<AlignmentAuditRun | null> {
  const supabase = await getSupabaseServiceRole();

  const { data, error } = await supabase
    .from("ui_backend_alignment")
    .select("audit_run_id, alignment_status, created_at")
    .order("created_at", { ascending: false })
    .limit(10000);

  if (error) {
    throw new Error(`Failed to fetch latest audit run: ${error.message}`);
  }

  if (!data || data.length === 0) {
    return null;
  }

  const latestRunId = data[0]!.audit_run_id;
  const createdAt = data[0]!.created_at;
  const runRows = data.filter((r) => r.audit_run_id === latestRunId);

  const counts: Record<UiAlignmentStatus, number> = {
    fully_functional: 0,
    visually_present_non_functional: 0,
    functional_no_ui: 0,
    backend_no_ui: 0,
    decorative: 0,
  };

  for (const row of runRows) {
    counts[row.alignment_status as UiAlignmentStatus] += 1;
  }

  return {
    runId: latestRunId,
    totalControls: runRows.length,
    fullyFunctional: counts.fully_functional,
    visuallyPresentNonFunctional: counts.visually_present_non_functional,
    functionalNoUi: counts.functional_no_ui,
    backendNoUi: counts.backend_no_ui,
    decorative: counts.decorative,
    createdAt,
  };
}

function mapRowToDomain(row: Record<string, unknown>): UiBackendAlignment {
  return {
    id: row.id as string,
    controlIdentifier: row.control_identifier as string,
    controlType: row.control_type as UiBackendAlignment["controlType"],
    alignmentStatus: row.alignment_status as UiAlignmentStatus,
    backendOperation: (row.backend_operation as string | null) ?? null,
    evidence: row.evidence as string,
    remediationAction: (row.remediation_action as string | null) ?? null,
    auditRunId: row.audit_run_id as string,
    createdAt: row.created_at as string,
  };
}