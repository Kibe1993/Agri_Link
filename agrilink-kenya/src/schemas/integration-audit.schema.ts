import { z } from "zod";

export const triggerIntegrationAuditSchema = z.object({
  persona: z
    .enum(["buyer", "seller", "administrator"])
    .optional(),
  workflow_filter: z.string().max(200).optional(),
});

export const auditResultQuerySchema = z.object({
  run_id: z.string().uuid(),
  persona: z
    .enum(["buyer", "seller", "administrator"])
    .optional(),
  status: z
    .enum(["pass", "fail", "partial"])
    .optional(),
  limit: z.number().int().min(1).max(1000).optional().default(500),
});

export const workflowStepSchema = z.object({
  step: z.string(),
  action: z.string(),
  result: z.enum(["success", "failure"]),
  detail: z.string().optional(),
});

export const integrationAuditResultSchema = z.object({
  id: z.string().uuid(),
  persona: z.enum(["buyer", "seller", "administrator"]),
  workflow_name: z.string(),
  workflow_steps: z.array(z.unknown()),
  pass_status: z.enum(["pass", "fail", "partial"]),
  failure_point: z.string().nullable(),
  failure_reason: z.string().nullable(),
  verified_at: z.string(),
  audit_run_id: z.string(),
});

export type TriggerIntegrationAuditInput = z.infer<typeof triggerIntegrationAuditSchema>;
export type AuditResultQuery = z.infer<typeof auditResultQuerySchema>;
export type WorkflowStepInput = z.infer<typeof workflowStepSchema>;
export type IntegrationAuditResultRow = z.infer<typeof integrationAuditResultSchema>;