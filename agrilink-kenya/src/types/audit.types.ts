export type AuditLogEntry = {
  admin_clerk_user_id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details?: Record<string, unknown>;
};

export type AuditLog = {
  id: string;
  admin_clerk_user_id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details: Record<string, unknown>;
  created_at: string;
};