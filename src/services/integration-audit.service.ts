import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { logInfo, logError } from "@/lib/logger";
import type { Database } from "@/types/database.types";
import type {
  IntegrationAuditResult,
  IntegrationAuditSummary,
  IntegrationAuditRun,
  AuditPersona,
  AuditPassStatus,
  WorkflowStep,
} from "@/types/integration-audit.types";

type AuditWorkflowResult = {
  persona: AuditPersona;
  workflowName: string;
  workflowSteps: WorkflowStep[];
  passStatus: AuditPassStatus;
  failurePoint?: string | null;
  failureReason?: string | null;
};

export async function triggerIntegrationAudit(
  results: AuditWorkflowResult[],
  correlationId?: string,
): Promise<string> {
  logInfo("integration.audit.started", { count: results.length }, correlationId);

  const supabase = await getSupabaseServiceRole();
  const auditRunId = crypto.randomUUID();

  if (results.length === 0) {
    logInfo("integration.audit.completed", { runId: auditRunId, count: 0 }, correlationId);
    return auditRunId;
  }

  const rows = results.map((r) => ({
    persona: r.persona,
    workflow_name: r.workflowName,
    workflow_steps: r.workflowSteps as unknown as Database["public"]["Tables"]["integration_audit_result"]["Insert"]["workflow_steps"],
    pass_status: r.passStatus,
    failure_point: r.failurePoint ?? null,
    failure_reason: r.failureReason ?? null,
    audit_run_id: auditRunId,
  }));

  const { error } = await supabase.from("integration_audit_result").insert(rows);

  if (error) {
    logError(
      "integration.audit.persist_failed",
      { runId: auditRunId, error: error.message },
      correlationId,
    );
    throw new Error(`Failed to persist audit results: ${error.message}`);
  }

  logInfo(
    "integration.audit.completed",
    { runId: auditRunId, count: results.length },
    correlationId,
  );

  return auditRunId;
}

export async function getAuditResults(
  runId: string,
  personaFilter?: AuditPersona,
  statusFilter?: AuditPassStatus,
  limit = 500,
): Promise<IntegrationAuditResult[]> {
  const supabase = await getSupabaseServiceRole();
  let query = supabase
    .from("integration_audit_result")
    .select("*")
    .eq("audit_run_id", runId)
    .order("verified_at", { ascending: false })
    .limit(limit);

  if (personaFilter) {
    query = query.eq("persona", personaFilter);
  }

  if (statusFilter) {
    query = query.eq("pass_status", statusFilter);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`Failed to fetch audit results: ${error.message}`);
  }

  return (data ?? []).map(mapRowToDomain);
}

export async function getAuditSummary(): Promise<IntegrationAuditSummary> {
  const supabase = await getSupabaseServiceRole();

  const { data, error } = await supabase
    .from("integration_audit_result")
    .select("persona, pass_status, audit_run_id, verified_at")
    .order("verified_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch audit summary: ${error.message}`);
  }

  const emptyByPersona: Record<AuditPersona, { total: number; passed: number; failed: number; partial: number }> = {
    buyer: { total: 0, passed: 0, failed: 0, partial: 0 },
    seller: { total: 0, passed: 0, failed: 0, partial: 0 },
    administrator: { total: 0, passed: 0, failed: 0, partial: 0 },
  };

  if (!data || data.length === 0) {
    return {
      totalWorkflows: 0,
      passed: 0,
      failed: 0,
      partial: 0,
      byPersona: emptyByPersona,
      lastRunId: null,
      lastRunAt: null,
      results: [],
    };
  }

  const lastRunId = data[0]!.audit_run_id;
  const lastRunAt = data[0]!.verified_at;
  const runRows = data.filter((r) => r.audit_run_id === lastRunId);

  const byPersona = { ...emptyByPersona };
  let passed = 0;
  let failed = 0;
  let partial = 0;

  for (const row of runRows) {
    const persona = row.persona as AuditPersona;
    const status = row.pass_status as AuditPassStatus;
    byPersona[persona].total += 1;
    if (status === "pass") {
      passed += 1;
      byPersona[persona].passed += 1;
    } else if (status === "fail") {
      failed += 1;
      byPersona[persona].failed += 1;
    } else {
      partial += 1;
      byPersona[persona].partial += 1;
    }
  }

  const results = await getAuditResults(lastRunId);

  return {
    totalWorkflows: runRows.length,
    passed,
    failed,
    partial,
    byPersona,
    lastRunId,
    lastRunAt,
    results,
  };
}

export async function getLatestAuditRun(): Promise<IntegrationAuditRun | null> {
  const supabase = await getSupabaseServiceRole();

  const { data, error } = await supabase
    .from("integration_audit_result")
    .select("audit_run_id, pass_status, verified_at")
    .order("verified_at", { ascending: false })
    .limit(10000);

  if (error) {
    throw new Error(`Failed to fetch latest audit run: ${error.message}`);
  }

  if (!data || data.length === 0) {
    return null;
  }

  const latestRunId = data[0]!.audit_run_id;
  const verifiedAt = data[0]!.verified_at;
  const runRows = data.filter((r) => r.audit_run_id === latestRunId);

  let passed = 0;
  let failed = 0;
  let partial = 0;

  for (const row of runRows) {
    const status = row.pass_status as AuditPassStatus;
    if (status === "pass") passed += 1;
    else if (status === "fail") failed += 1;
    else partial += 1;
  }

  return {
    runId: latestRunId,
    totalWorkflows: runRows.length,
    passed,
    failed,
    partial,
    createdAt: verifiedAt,
  };
}

function mapRowToDomain(row: Record<string, unknown>): IntegrationAuditResult {
  return {
    id: row.id as string,
    persona: row.persona as AuditPersona,
    workflowName: row.workflow_name as string,
    workflowSteps: (row.workflow_steps as WorkflowStep[]) ?? [],
    passStatus: row.pass_status as AuditPassStatus,
    failurePoint: (row.failure_point as string | null) ?? null,
    failureReason: (row.failure_reason as string | null) ?? null,
    verifiedAt: row.verified_at as string,
    auditRunId: row.audit_run_id as string,
  };
}