import { z } from "zod";

export const triggerAuditSchema = z.object({
  scope: z
    .enum(["all", "components", "pages", "api_routes"])
    .optional()
    .default("all"),
});

export const auditResultQuerySchema = z.object({
  run_id: z.string().uuid(),
  status: z
    .enum([
      "fully_functional",
      "visually_present_non_functional",
      "functional_no_ui",
      "backend_no_ui",
      "decorative",
    ])
    .optional(),
  limit: z.number().int().min(1).max(1000).optional().default(500),
});

export const alignmentResultSchema = z.object({
  id: z.string().uuid(),
  control_identifier: z.string(),
  control_type: z.enum([
    "button",
    "form",
    "filter",
    "search_field",
    "sort_control",
    "pagination",
    "dashboard_statistic",
    "admin_action",
    "link",
  ]),
  alignment_status: z.enum([
    "fully_functional",
    "visually_present_non_functional",
    "functional_no_ui",
    "backend_no_ui",
    "decorative",
  ]),
  backend_operation: z.string().nullable(),
  evidence: z.string(),
  remediation_action: z.string().nullable(),
  audit_run_id: z.string().uuid(),
  created_at: z.string(),
});

export type TriggerAuditInput = z.infer<typeof triggerAuditSchema>;
export type AuditResultQuery = z.infer<typeof auditResultQuerySchema>;
export type AlignmentResult = z.infer<typeof alignmentResultSchema>;