import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { writeAuditLog } from "@/services/audit.service";
import { requirePermission } from "@/lib/permissions";
import { clerkClient } from "@clerk/nextjs/server";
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
  status: string | null;
  moderation_status: string | null;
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
  requirePermission(session, "admin:users:manage");
  const supabase = await getSupabase();

  // NF-03 fix: Fetch clerk_user_id before suspending, then ban in Clerk
  // to immediately revoke all sessions. Without this, a suspended user
  // retains full API access until their Clerk session expires naturally.
  const { data: profile } = await supabase
    .from("profile")
    .select("clerk_user_id")
    .eq("id", userId)
    .maybeSingle();

  const { error } = await supabase.from("profile").update({ is_active: false }).eq("id", userId);
  if (error) throw new Error(`Failed to suspend user: ${error.message}`);

  // Best-effort Clerk ban — log warning if it fails but don't block the suspension.
  if (profile?.clerk_user_id) {
    try {
      const client = await clerkClient();
      await client.users.banUser(profile.clerk_user_id);
    } catch (clerkError) {
      console.warn(
        "[admin.service] Failed to ban user in Clerk — profile suspended but session may remain active:",
        clerkError instanceof Error ? clerkError.message : "unknown error",
      );
    }
  }

  await writeAuditLog({
    admin_clerk_user_id: session.clerkUserId,
    action: "user_suspend",
    entity_type: "profile",
    entity_id: userId,
    after: { is_active: false },
  });
}

export async function reactivateUser(session: Session, userId: string): Promise<void> {
  requirePermission(session, "admin:users:manage");
  const supabase = await getSupabase();

  // NF-03 fix: Also unban in Clerk to restore session access.
  const { data: profile } = await supabase
    .from("profile")
    .select("clerk_user_id")
    .eq("id", userId)
    .maybeSingle();

  const { error } = await supabase.from("profile").update({ is_active: true }).eq("id", userId);
  if (error) throw new Error(`Failed to reactivate user: ${error.message}`);

  if (profile?.clerk_user_id) {
    try {
      const client = await clerkClient();
      await client.users.unbanUser(profile.clerk_user_id);
    } catch (clerkError) {
      console.warn(
        "[admin.service] Failed to unban user in Clerk:",
        clerkError instanceof Error ? clerkError.message : "unknown error",
      );
    }
  }

  await writeAuditLog({
    admin_clerk_user_id: session.clerkUserId,
    action: "user_reactivate",
    entity_type: "profile",
    entity_id: userId,
    after: { is_active: true },
  });
}
export type AdminOrganisation = {
  id: string;
  name: string;
  organisation_type: string;
  verification_status: string;
  status: string;
  created_at: string;
  member_count: number;
  owner_name: string | null;
};

export type AdminServiceOffering = {
  id: string;
  title: string;
  slug: string;
  price: number;
  pricing_model: string;
  status: string;
  provider_name: string | null;
  category_name: string;
  created_at: string;
};

export type AdminInstitutionalOffering = {
  id: string;
  title: string;
  slug: string;
  offering_type: string;
  status: string;
  organisation_name: string | null;
  category_name: string;
  created_at: string;
};

export type AdminMarketplaceAnalytics = {
  totalOrganisations: number;
  verifiedOrganisations: number;
  totalServiceOfferings: number;
  activeServiceOfferings: number;
  totalInstitutionalOfferings: number;
  activeInstitutionalOfferings: number;
  pendingVerifications: number;
  activeSubscriptions: number;
  totalServiceEnquiries: number;
  totalInstitutionalEnquiries: number;
};

export async function getAdminOrganisations(
  filters?: { type?: string; verification_status?: string; status?: string },
  limit = 50,
): Promise<AdminOrganisation[]> {
  const supabase = await getSupabase();
  let query = supabase
    .from("organisation")
    .select(
      `
        id,
        name,
        organisation_type,
        verification_status,
        status,
        created_at,
        organisation_member!inner ( profile_id ),
        owner:organisation_member!inner ( profile:profile_id ( full_name ) )
      `,
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  if (filters?.type) query = query.eq("organisation_type", filters.type as Database["public"]["Enums"]["organisation_type_enum"]);
  if (filters?.verification_status) query = query.eq("verification_status", filters.verification_status as Database["public"]["Enums"]["verification_status_enum"]);
  if (filters?.status) query = query.eq("status", filters.status as Database["public"]["Enums"]["organisation_status_enum"]);

  const { data } = await query;
  if (!data) return [];

  return (data as unknown[]).map((row) => {
    const r = row as Record<string, unknown>;
    const members = (r.organisation_member as unknown[]) ?? [];
    const ownerData = r.owner as unknown[];
    const ownerEntry = (ownerData as Array<{ profile: { full_name: string | null } } | null>)?.[0];
    return {
      id: r.id as string,
      name: r.name as string,
      organisation_type: r.organisation_type as string,
      verification_status: r.verification_status as string,
      status: r.status as string,
      created_at: r.created_at as string,
      member_count: members.length,
      owner_name: ownerEntry?.profile?.full_name ?? null,
    };
  });
}

export async function suspendOrganisation(session: Session, organisationId: string): Promise<void> {
  requirePermission(session, "admin:organisations:manage");
  const supabase = await getSupabase();
  const { error } = await supabase
    .from("organisation")
    .update({ status: "suspended" as Database["public"]["Enums"]["organisation_status_enum"] })
    .eq("id", organisationId);
  if (error) throw new Error(`Failed to suspend organisation: ${error.message}`);

  await writeAuditLog({
    admin_clerk_user_id: session.clerkUserId,
    action: "organisation_suspend",
    entity_type: "organisation",
    entity_id: organisationId,
    after: { status: "suspended" },
  });
}

export async function reactivateOrganisation(session: Session, organisationId: string): Promise<void> {
  requirePermission(session, "admin:organisations:manage");
  const supabase = await getSupabase();
  const { error } = await supabase
    .from("organisation")
    .update({ status: "active" as Database["public"]["Enums"]["organisation_status_enum"] })
    .eq("id", organisationId);
  if (error) throw new Error(`Failed to reactivate organisation: ${error.message}`);

  await writeAuditLog({
    admin_clerk_user_id: session.clerkUserId,
    action: "organisation_reactivate",
    entity_type: "organisation",
    entity_id: organisationId,
    after: { status: "active" },
  });
}

export async function dissolveOrganisation(session: Session, organisationId: string): Promise<void> {
  requirePermission(session, "admin:organisations:manage");
  const supabase = await getSupabase();

  const { data: org } = await supabase
    .from("organisation")
    .select("name")
    .eq("id", organisationId)
    .maybeSingle();

  if (!org) throw new Error("Organisation not found");

  const { error: memberError } = await supabase.from("organisation_member").delete().eq("organisation_id", organisationId);
  if (memberError) throw new Error(`Failed to remove members: ${memberError.message}`);

  const { error: orgError } = await supabase.from("organisation").delete().eq("id", organisationId);
  if (orgError) throw new Error(`Failed to dissolve organisation: ${orgError.message}`);

  await writeAuditLog({
    admin_clerk_user_id: session.clerkUserId,
    action: "organisation_dissolve",
    entity_type: "organisation",
    entity_id: organisationId,
    before: { name: (org as { name: string }).name },
  });
}

export async function getAdminServiceOfferings(limit = 50): Promise<AdminServiceOffering[]> {
  const supabase = await getSupabase();
  const { data } = await supabase
    .from("service_offering")
    .select(
      `
        id,
        title,
        slug,
        price,
        pricing_model,
        status,
        created_at,
        category:category_id ( name ),
        provider:provider_profile_id ( full_name )
      `,
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  if (!data) return [];

  return (data as unknown[]).map((row) => {
    const r = row as Record<string, unknown>;
    const category = r.category as { name: string } | null;
    const provider = r.provider as { full_name: string | null } | null;
    return {
      id: r.id as string,
      title: r.title as string,
      slug: r.slug as string,
      price: Number(r.price),
      pricing_model: r.pricing_model as string,
      status: r.status as string,
      provider_name: provider?.full_name ?? null,
      category_name: category?.name ?? "",
      created_at: r.created_at as string,
    };
  });
}

export async function suspendServiceOffering(session: Session, offeringId: string): Promise<void> {
  requirePermission(session, "admin:services:read");
  const supabase = await getSupabase();

  const { error: rpcError } = await supabase.rpc("transition_service_offering_status", {
    p_offering_id: offeringId,
    p_new_status: "suspended",
    p_actor: session.clerkUserId,
  });
  if (rpcError) throw new Error(`Failed to suspend service offering: ${rpcError.message}`);

  await writeAuditLog({
    admin_clerk_user_id: session.clerkUserId,
    action: "service_offering_suspend",
    entity_type: "service_offering",
    entity_id: offeringId,
    after: { status: "suspended" },
  });
}

export async function getAdminInstitutionalOfferings(limit = 50): Promise<AdminInstitutionalOffering[]> {
  const supabase = await getSupabase();
  const { data } = await supabase
    .from("institutional_offering")
    .select(
      `
        id,
        title,
        slug,
        offering_type,
        status,
        created_at,
        category:category_id ( name ),
        organisation:organisation_id ( name )
      `,
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  if (!data) return [];

  return (data as unknown[]).map((row) => {
    const r = row as Record<string, unknown>;
    const category = r.category as { name: string } | null;
    const org = r.organisation as { name: string } | null;
    return {
      id: r.id as string,
      title: r.title as string,
      slug: r.slug as string,
      offering_type: r.offering_type as string,
      status: r.status as string,
      organisation_name: org?.name ?? null,
      category_name: category?.name ?? "",
      created_at: r.created_at as string,
    };
  });
}

export async function suspendInstitutionalOffering(session: Session, offeringId: string): Promise<void> {
  requirePermission(session, "admin:institutional:read");
  const supabase = await getSupabase();

  const { error: rpcError } = await supabase.rpc("transition_institutional_offering_status", {
    p_offering_id: offeringId,
    p_new_status: "suspended",
    p_actor: session.clerkUserId,
  });
  if (rpcError) throw new Error(`Failed to suspend institutional offering: ${rpcError.message}`);

  await writeAuditLog({
    admin_clerk_user_id: session.clerkUserId,
    action: "institutional_offering_suspend",
    entity_type: "institutional_offering",
    entity_id: offeringId,
    after: { status: "suspended" },
  });
}

export async function getAdminMarketplaceAnalytics(): Promise<AdminMarketplaceAnalytics> {
  const supabase = await getSupabase();

  const [
    orgsResult,
    verifiedOrgsResult,
    serviceOfferingsResult,
    activeServiceOfferingsResult,
    institutionalOfferingsResult,
    activeInstitutionalOfferingsResult,
    pendingVerificationsResult,
    activeSubscriptionsResult,
    serviceEnquiriesResult,
    institutionalEnquiriesResult,
  ] = await Promise.all([
    supabase.from("organisation").select("id", { count: "exact", head: true }),
    supabase.from("organisation").select("id", { count: "exact", head: true }).eq("verification_status", "verified"),
    supabase.from("service_offering").select("id", { count: "exact", head: true }),
    supabase.from("service_offering").select("id", { count: "exact", head: true }).eq("status", "active"),
    supabase.from("institutional_offering").select("id", { count: "exact", head: true }),
    supabase.from("institutional_offering").select("id", { count: "exact", head: true }).eq("status", "active"),
    supabase.from("verification_submission").select("id", { count: "exact", head: true }).eq("status", "submitted"),
    supabase.from("subscription").select("id", { count: "exact", head: true }).eq("status", "active"),
    supabase.from("service_enquiry").select("id", { count: "exact", head: true }),
    supabase.from("institutional_enquiry").select("id", { count: "exact", head: true }),
  ]);

  return {
    totalOrganisations: orgsResult.count ?? 0,
    verifiedOrganisations: verifiedOrgsResult.count ?? 0,
    totalServiceOfferings: serviceOfferingsResult.count ?? 0,
    activeServiceOfferings: activeServiceOfferingsResult.count ?? 0,
    totalInstitutionalOfferings: institutionalOfferingsResult.count ?? 0,
    activeInstitutionalOfferings: activeInstitutionalOfferingsResult.count ?? 0,
    pendingVerifications: pendingVerificationsResult.count ?? 0,
    activeSubscriptions: activeSubscriptionsResult.count ?? 0,
    totalServiceEnquiries: serviceEnquiriesResult.count ?? 0,
    totalInstitutionalEnquiries: institutionalEnquiriesResult.count ?? 0,
  };
}
export type AdminUserDetail = AdminUser & {
  listings: Array<{
    id: string;
    title: string;
    status: string | null;
    moderation_status: string | null;
    price: number;
    created_at: string;
  }>;
  reports: Array<{
    id: string;
    reason: string;
    status: string;
    created_at: string;
  }>;
  payments: Array<{
    id: string;
    amount: number;
    status: string;
    purpose: string;
    created_at: string;
  }>;
  auditHistory: AuditLog[];
};

export async function getAdminUserDetail(userId: string): Promise<AdminUserDetail | null> {
  const supabase = await getSupabase();

  const [profileResult, listingsResult, reportsResult, paymentsResult, auditResult] = await Promise.all([
    supabase.from("profile").select("*").eq("id", userId).maybeSingle(),
    supabase
      .from("listing")
      .select("id, title, status, moderation_status, price, created_at")
      .eq("seller_profile_id", userId)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("report")
      .select("id, reason, status, created_at")
      .eq("reporter_profile_id", userId)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("payment")
      .select("id, amount, status, purpose, created_at")
      .eq("profile_id", userId)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("audit_log")
      .select("*")
      .eq("entity_type", "profile")
      .eq("entity_id", userId)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  if (!profileResult.data) return null;

  return {
    ...(profileResult.data as AdminUser),
    listings: (listingsResult.data as AdminUserDetail["listings"] | null) ?? [],
    reports: (reportsResult.data as AdminUserDetail["reports"] | null) ?? [],
    payments: (paymentsResult.data as AdminUserDetail["payments"] | null) ?? [],
    auditHistory: (auditResult.data as AuditLog[] | null) ?? [],
  };
}
export type AdminListingDetail = {
  id: string;
  title: string;
  reference: string;
  price: number;
  status: string | null;
  moderation_status: string | null;
  description: string | null;
  primary_image_url: string | null;
  created_at: string;
  expires_at: string | null;
  seller_name: string | null;
  seller_id: string | null;
  category_name: string;
  pricing_snapshot: Record<string, unknown> | null;
  reports: Array<{
    id: string;
    reason: string;
    status: string;
    description: string;
    created_at: string;
  }>;
  payments: Array<{
    id: string;
    amount: number;
    status: string;
    payment_purpose: string;
    created_at: string;
  }>;
  statusHistory: Array<{
    id: string;
    from_status: string | null;
    to_status: string;
    reason: string | null;
    created_at: string;
  }>;
  auditHistory: AuditLog[];
};

export async function getAdminListingDetail(listingId: string): Promise<AdminListingDetail | null> {
  const supabase = await getSupabase();

  const [listingResult, reportsResult, paymentsResult, historyResult, auditResult, imageResult] = await Promise.all([
    supabase
      .from("listing")
      .select(
        `
        id,
        title,
        reference,
        price,
        status,
        moderation_status,
        description,
        created_at,
        expires_at,
        pricing_snapshot,
        seller:seller_profile_id ( full_name, id ),
        category:category_id ( name )
      `,
      )
      .eq("id", listingId)
      .maybeSingle(),
    supabase
      .from("report")
      .select("id, reason, status, description, created_at")
      .eq("listing_id", listingId)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("payment")
      .select("id, amount, status, payment_purpose, created_at")
      .eq("listing_id", listingId)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("listing_status_history")
      .select("id, from_status, to_status, reason, created_at")
      .eq("listing_id", listingId)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("audit_log")
      .select("*")
      .eq("entity_type", "listing")
      .eq("entity_id", listingId)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("entity_media")
      .select("public_url")
      .eq("entity_type", "listing")
      .eq("entity_id", listingId)
      .eq("is_primary", true)
      .maybeSingle(),
  ]);

  if (!listingResult.data) return null;

  const row = listingResult.data as Record<string, unknown>;
  const seller = row.seller as { full_name: string | null; id: string } | null;
  const category = row.category as { name: string } | null;
  const image = imageResult.data as { public_url: string | null } | null;

  return {
    id: row.id as string,
    title: row.title as string,
    reference: row.reference as string,
    price: Number(row.price),
    status: row.status as string,
    moderation_status: row.moderation_status as string,
    description: row.description as string | null,
    primary_image_url: image?.public_url ?? null,
    created_at: row.created_at as string,
    expires_at: row.expires_at as string | null,
    seller_name: seller?.full_name ?? null,
    seller_id: seller?.id ?? null,
    category_name: category?.name ?? "",
    pricing_snapshot: (row.pricing_snapshot as Record<string, unknown> | null) ?? null,
    reports: (reportsResult.data as AdminListingDetail["reports"] | null) ?? [],
    payments: (paymentsResult.data as AdminListingDetail["payments"] | null) ?? [],
    statusHistory: (historyResult.data as AdminListingDetail["statusHistory"] | null) ?? [],
    auditHistory: (auditResult.data as AuditLog[] | null) ?? [],
  };
}
export type AdminSubscription = {
  id: string;
  package: string;
  status: string;
  included_listings: number;
  remaining_listings: number;
  starts_at: string;
  expires_at: string;
  cancelled_at: string | null;
  created_at: string;
  profile_name: string | null;
  organisation_name: string | null;
};

export type AdminCredit = {
  id: string;
  credits_purchased: number;
  credits_remaining: number;
  created_at: string;
  profile_name: string | null;
};

export async function getAdminSubscriptions(limit = 50): Promise<AdminSubscription[]> {
  const supabase = await getSupabase();
  const { data } = await supabase
    .from("subscription")
    .select(
      `
      id,
      package,
      status,
      included_listings,
      remaining_listings,
      starts_at,
      expires_at,
      cancelled_at,
      created_at,
      profile:profile_id ( full_name ),
      organisation:organisation_id ( name )
    `,
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  if (!data) return [];

  return (data as unknown[]).map((row) => {
    const r = row as Record<string, unknown>;
    const profile = r.profile as { full_name: string | null } | null;
    const org = r.organisation as { name: string } | null;
    return {
      id: r.id as string,
      package: r.package as string,
      status: r.status as string,
      included_listings: r.included_listings as number,
      remaining_listings: r.remaining_listings as number,
      starts_at: r.starts_at as string,
      expires_at: r.expires_at as string,
      cancelled_at: r.cancelled_at as string | null,
      created_at: r.created_at as string,
      profile_name: profile?.full_name ?? null,
      organisation_name: org?.name ?? null,
    };
  });
}

export async function getAdminCredits(limit = 50): Promise<AdminCredit[]> {
  const supabase = await getSupabase();
  const { data } = await supabase
    .from("listing_credit")
    .select(
      `
      id,
      credits_purchased,
      credits_remaining,
      created_at,
      profile:profile_id ( full_name )
    `,
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  if (!data) return [];

  return (data as unknown[]).map((row) => {
    const r = row as Record<string, unknown>;
    const profile = r.profile as { full_name: string | null } | null;
    return {
      id: r.id as string,
      credits_purchased: r.credits_purchased as number,
      credits_remaining: r.credits_remaining as number,
      created_at: r.created_at as string,
      profile_name: profile?.full_name ?? null,
    };
  });
}