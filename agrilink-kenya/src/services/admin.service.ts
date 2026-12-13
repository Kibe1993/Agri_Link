import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { writeAuditLog } from "@/services/audit.service";
import { requirePermission } from "@/lib/permissions";
import type { AuditLog } from "@/types/audit.types";
import type { Payment } from "@/types/payment.types";
import type { PricingConfig } from "@/types/payment.types";
import type { Session } from "@/types/auth.types";
import type { Database } from "@/types/database.types";
import { AuthorizationError } from "@/types/auth.types";

export type AdminOverviewStats = {
  totalUsers: number;
  newUsers30d: number;
  activeSellers: number;
  activeListings: number;
  pendingModeration: number;
  paidListings: number;
  grossRevenue: number;
  netRevenue: number;
  reversals: number;
  failedPayments: number;
  reportedListings: number;
};

export type AdminUser = {
  id: string;
  clerk_user_id: string;
  full_name: string | null;
  email: string | null;
  phone_number: string | null;
  account_type: string;
  is_active: boolean;
  created_at: string;
};

export type AdminListing = {
  id: string;
  title: string;
  reference: string;
  price: number;
  status: string;
  moderation_status: string;
  seller_name: string | null;
  category_name: string;
  created_at: string;
};

export type AdminReport = {
  id: string;
  listing_id: string;
  reporter_profile_id: string;
  reason: string;
  description: string;
  status: string;
  assigned_to: string | null;
  resolution_note: string | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
};

export type AdminSupportTicket = {
  id: string;
  requester_profile_id: string;
  subject: string;
  description: string;
  status: string;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
};

async function getSupabase() {
  return getSupabaseServiceRole();
}

export async function getAdminOverviewStats(): Promise<AdminOverviewStats> {
  const supabase = await getSupabase();
  const { data, error } = await supabase.rpc("get_admin_overview");
  if (error || !data) {
    throw new Error(`Failed to fetch admin overview: ${error?.message ?? "unknown"}`);
  }
  const d = data as Record<string, unknown>;
  return {
    totalUsers: Number(d.total_users ?? 0),
    newUsers30d: Number(d.new_users_30d ?? 0),
    activeSellers: Number(d.active_sellers ?? 0),
    activeListings: Number(d.active_listings ?? 0),
    pendingModeration: Number(d.pending_moderation ?? 0),
    paidListings: Number(d.paid_listings ?? 0),
    grossRevenue: Number(d.gross_revenue ?? 0),
    netRevenue: Number(d.net_revenue ?? 0),
    reversals: Number(d.reversals ?? 0),
    failedPayments: Number(d.failed_payments ?? 0),
    reportedListings: Number(d.reported_listings ?? 0),
  };
}

export async function getAdminUsers(limit = 50): Promise<AdminUser[]> {
  const supabase = await getSupabase();
  const { data } = await supabase
    .from("profile")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  return (data as AdminUser[] | null) ?? [];
}

export async function getAdminListings(limit = 50): Promise<AdminListing[]> {
  const supabase = await getSupabase();
  const { data } = await supabase
    .from("listing")
    .select(
      `
        id,
        title,
        reference,
        price,
        status,
        moderation_status,
        created_at,
        category:category_id ( name ),
        seller:seller_profile_id ( full_name )
      `,
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  if (!data) return [];

  return (data as unknown[]).map((row) => {
    const r = row as Record<string, unknown>;
    const category = r.category as { name: string } | null;
    const seller = r.seller as { full_name: string | null } | null;
    return {
      id: r.id as string,
      title: r.title as string,
      reference: r.reference as string,
      price: Number(r.price),
      status: r.status as string,
      moderation_status: r.moderation_status as string,
      seller_name: seller?.full_name ?? null,
      category_name: category?.name ?? "",
      created_at: r.created_at as string,
    };
  });
}

export async function getAdminPayments(limit = 50): Promise<Payment[]> {
  const supabase = await getSupabase();
  const { data } = await supabase
    .from("payment")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  return (data as Payment[] | null) ?? [];
}

export async function getAdminPricingConfig(): Promise<PricingConfig[]> {
  const supabase = await getSupabase();
  const { data } = await supabase.from("pricing_config").select("*").order("key", { ascending: true });
  return (data as PricingConfig[] | null) ?? [];
}

export async function getAdminAuditLog(limit = 100): Promise<AuditLog[]> {
  const supabase = await getSupabase();
  const { data } = await supabase
    .from("audit_log")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  return (data as AuditLog[] | null) ?? [];
}
export async function getAdminReports(limit = 50): Promise<AdminReport[]> {
  const supabase = await getSupabase();
  const { data } = await supabase
    .from("report")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data as AdminReport[] | null) ?? [];
}

export async function updateReport(
  session: Session,
  reportId: string,
  update: { status?: string; assigned_to?: string | null; resolution_note?: string | null },
): Promise<void> {
  requirePermission(session, "admin:reports:update");
  const supabase = await getSupabase();
  const updateValue: Database["public"]["Tables"]["report"]["Update"] = {};
  if (update.status) updateValue.status = update.status as Database["public"]["Enums"]["report_status_enum"];
  if (update.assigned_to !== undefined) updateValue.assigned_to = update.assigned_to;
  if (update.resolution_note !== undefined) updateValue.resolution_note = update.resolution_note;
  if (update.status === "resolved" || update.status === "dismissed") {
    updateValue.resolved_at = new Date().toISOString();
  }
  const { error } = await supabase.from("report").update(updateValue).eq("id", reportId);
  if (error) throw new Error(`Failed to update report: ${error.message}`);

  await writeAuditLog({
    admin_clerk_user_id: session.clerkUserId,
    action: "report_update",
    entity_type: "report",
    entity_id: reportId,
    after: update,
  });
}

export async function getAdminTickets(limit = 50): Promise<AdminSupportTicket[]> {
  const supabase = await getSupabase();
  const { data } = await supabase
    .from("support_ticket")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data as AdminSupportTicket[] | null) ?? [];
}

export async function createTicket(
  session: Session,
  input: { subject: string; description: string },
): Promise<AdminSupportTicket> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabase();
  const { data, error } = await supabase
    .from("support_ticket")
    .insert({
      requester_profile_id: session.profile.id,
      subject: input.subject,
      description: input.description,
    })
    .select("*")
    .single();
  if (error || !data) throw new Error(`Failed to create ticket: ${error?.message ?? "unknown"}`);
  return data as AdminSupportTicket;
}

export async function updateTicket(
  session: Session,
  ticketId: string,
  update: { status?: string; assigned_to?: string | null },
): Promise<void> {
  requirePermission(session, "admin:reports:update");
  const supabase = await getSupabase();
  const updateValue: Database["public"]["Tables"]["support_ticket"]["Update"] = {};
  if (update.status) updateValue.status = update.status as Database["public"]["Enums"]["support_ticket_status_enum"];
  if (update.assigned_to !== undefined) updateValue.assigned_to = update.assigned_to;
  if (update.status === "resolved" || update.status === "closed") {
    updateValue.resolved_at = new Date().toISOString();
  }
  const { error } = await supabase.from("support_ticket").update(updateValue).eq("id", ticketId);
  if (error) throw new Error(`Failed to update ticket: ${error.message}`);

  await writeAuditLog({
    admin_clerk_user_id: session.clerkUserId,
    action: "ticket_update",
    entity_type: "support_ticket",
    entity_id: ticketId,
    after: update,
  });
}

export async function suspendUser(session: Session, userId: string): Promise<void> {
  requirePermission(session, "admin:users:read");
  const supabase = await getSupabase();
  const { error } = await supabase.from("profile").update({ is_active: false }).eq("id", userId);
  if (error) throw new Error(`Failed to suspend user: ${error.message}`);

  await writeAuditLog({
    admin_clerk_user_id: session.clerkUserId,
    action: "user_suspend",
    entity_type: "profile",
    entity_id: userId,
    after: { is_active: false },
  });
}

export async function reactivateUser(session: Session, userId: string): Promise<void> {
  requirePermission(session, "admin:users:read");
  const supabase = await getSupabase();
  const { error } = await supabase.from("profile").update({ is_active: true }).eq("id", userId);
  if (error) throw new Error(`Failed to reactivate user: ${error.message}`);

  await writeAuditLog({
    admin_clerk_user_id: session.clerkUserId,
    action: "user_reactivate",
    entity_type: "profile",
    entity_id: userId,
    after: { is_active: true },
  });
}