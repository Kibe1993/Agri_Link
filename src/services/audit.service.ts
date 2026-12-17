import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import type { AuditLogEntry, AuditLog } from "@/types/audit.types";
import type { Database } from "@/types/database.types";

type AuditLogInsert = Database["public"]["Tables"]["audit_log"]["Insert"];

export async function writeAuditLog(entry: AuditLogEntry): Promise<void> {
  const supabase = await getSupabaseServiceRole();

  const details: Record<string, unknown> = { ...(entry.details ?? {}) };
  if (entry.before !== undefined) details.before = entry.before;
  if (entry.after !== undefined) details.after = entry.after;
  if (entry.reason !== undefined && entry.reason !== null) details.reason = entry.reason;

  const insertValue: AuditLogInsert = {
    admin_clerk_user_id: entry.admin_clerk_user_id,
    action: entry.action,
    entity_type: entry.entity_type,
    entity_id: entry.entity_id,
    details: details as unknown as AuditLogInsert["details"],
  };

  const { error } = await supabase.from("audit_log").insert(insertValue);

  if (error) {
    throw new Error(`Audit log write failed: ${error.message}`);
  }
}

export async function getAuditLog(
  entityType: string,
  entityId: string,
  limit = 50,
): Promise<AuditLogEntry[]> {
  const supabase = await getSupabaseServiceRole();
  const { data } = await supabase
    .from("audit_log")
    .select("*")
    .eq("entity_type", entityType)
    .eq("entity_id", entityId)
    .order("created_at", { ascending: false })
    .limit(limit);

  return (data as AuditLogEntry[] | null) ?? [];
}
export async function getRecentAuditLogs(entityTypes: string[], limit = 20): Promise<AuditLog[]> {
  const supabase = await getSupabaseServiceRole();
  const { data } = await supabase
    .from("audit_log")
    .select("*")
    .in("entity_type", entityTypes)
    .order("created_at", { ascending: false })
    .limit(limit);

  return (data as AuditLog[] | null) ?? [];
}