import { getSupabaseServiceRole } from "@/lib/supabase/server";
import type { AuditLog } from "@/types/audit.types";
import type { Payment } from "@/types/payment.types";
import type { PricingConfig } from "@/types/payment.types";

export type AdminOverviewStats = {
  totalUsers: number;
  activeSellers: number;
  activeListings: number;
  pendingModeration: number;
  paidListings: number;
  grossRevenue: number;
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

async function getSupabase() {
  return getSupabaseServiceRole();
}

export async function getAdminOverviewStats(): Promise<AdminOverviewStats> {
  const supabase = await getSupabase();

  const [
    { count: totalUsers },
    { count: activeSellers },
    { count: activeListings },
    { count: pendingModeration },
    { count: reportedListings },
  ] = await Promise.all([
    supabase.from("profile").select("*", { count: "exact", head: true }),
    supabase.from("profile").select("*", { count: "exact", head: true }).eq("is_active", true).in("account_type", ["individual", "business", "service_provider"]),
    supabase.from("listing").select("*", { count: "exact", head: true }).eq("status", "active"),
    supabase.from("listing").select("*", { count: "exact", head: true }).eq("moderation_status", "pending_review"),
    supabase.from("report").select("*", { count: "exact", head: true }).eq("status", "open"),
  ]);

  const { data: payments } = await supabase
    .from("payment")
    .select("amount, status")
    .in("status", ["successful", "failed"]);

  const paymentRows = (payments as Array<{ amount: number; status: string }> | null) ?? [];
  const successful = paymentRows.filter((p) => p.status === "successful");
  const grossRevenue = successful.reduce((sum, p) => sum + Number(p.amount), 0);
  const failedPayments = paymentRows.filter((p) => p.status === "failed").length;

  return {
    totalUsers: totalUsers ?? 0,
    activeSellers: activeSellers ?? 0,
    activeListings: activeListings ?? 0,
    pendingModeration: pendingModeration ?? 0,
    paidListings: successful.length,
    grossRevenue,
    failedPayments,
    reportedListings: reportedListings ?? 0,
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