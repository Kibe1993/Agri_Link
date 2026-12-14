export type AuditPersona = "buyer" | "seller" | "administrator";

export type AuditPassStatus = "pass" | "fail" | "partial";

export type WorkflowStep = {
  step: string;
  action: string;
  result: "success" | "failure";
  detail?: string;
};

export type IntegrationAuditResult = {
  id: string;
  persona: AuditPersona;
  workflowName: string;
  workflowSteps: WorkflowStep[];
  passStatus: AuditPassStatus;
  failurePoint: string | null;
  failureReason: string | null;
  verifiedAt: string;
  auditRunId: string;
};

export type IntegrationAuditSummary = {
  totalWorkflows: number;
  passed: number;
  failed: number;
  partial: number;
  byPersona: Record<AuditPersona, { total: number; passed: number; failed: number; partial: number }>;
  lastRunId: string | null;
  lastRunAt: string | null;
  results: IntegrationAuditResult[];
};

export type IntegrationAuditRun = {
  runId: string;
  totalWorkflows: number;
  passed: number;
  failed: number;
  partial: number;
  createdAt: string;
};