export type UiControlType =
  | "button"
  | "form"
  | "filter"
  | "search_field"
  | "sort_control"
  | "pagination"
  | "dashboard_statistic"
  | "admin_action"
  | "link";

export type UiAlignmentStatus =
  | "fully_functional"
  | "visually_present_non_functional"
  | "functional_no_ui"
  | "backend_no_ui"
  | "decorative";

export type UiBackendAlignment = {
  id: string;
  controlIdentifier: string;
  controlType: UiControlType;
  alignmentStatus: UiAlignmentStatus;
  backendOperation: string | null;
  evidence: string;
  remediationAction: string | null;
  auditRunId: string;
  createdAt: string;
};

export type AlignmentAuditRun = {
  runId: string;
  totalControls: number;
  fullyFunctional: number;
  visuallyPresentNonFunctional: number;
  functionalNoUi: number;
  backendNoUi: number;
  decorative: number;
  createdAt: string;
};

export type AlignmentSummary = {
  byStatus: Record<UiAlignmentStatus, number>;
  total: number;
  lastRunId: string | null;
  lastRunAt: string | null;
};