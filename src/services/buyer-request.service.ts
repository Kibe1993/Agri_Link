import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { getSupabasePublic } from "@/lib/supabase/public";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { createBuyerRequestSchema, updateBuyerRequestSchema } from "@/schemas/buyer-request.schema";
import type { CreateBuyerRequestInput, UpdateBuyerRequestInput } from "@/schemas/buyer-request.schema";
import type { BuyerRequest } from "@/types/buyer-request.types";
import type { Database } from "@/types/database.types";
import type { Session } from "@/types/auth.types";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";
import { canTransition } from "@/lib/buyer-request-state-machine";

type BuyerRequestInsert = Database["public"]["Tables"]["buyer_request"]["Insert"];
type BuyerRequestUpdate = Database["public"]["Tables"]["buyer_request"]["Update"];

export async function createBuyerRequest(session: Session, input: CreateBuyerRequestInput): Promise<BuyerRequest> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const parsed = createBuyerRequestSchema.parse(input);
  const supabase = await getSupabaseAuthenticated();

  const insertValue: BuyerRequestInsert = {
    profile_id: session.profile.id,
    category_id: parsed.category_id,
    title: parsed.title,
    description: parsed.description ?? null,
    quantity: parsed.quantity ?? null,
    quantity_unit: parsed.quantity_unit ?? null,
    minimum_budget: parsed.minimum_budget ?? null,
    maximum_budget: parsed.maximum_budget ?? null,
    county_id: parsed.county_id ?? session.profile.county_id ?? null,
    locality: parsed.locality ?? null,
    expires_at: parsed.expires_at,
  };

  const { data, error } = await supabase
    .from("buyer_request")
    .insert(insertValue)
    .select("*")
    .single();

  if (error || !data) throw new Error(`Failed to create buyer request: ${error?.message ?? "unknown"}`);
  return data as BuyerRequest;
}

export async function updateBuyerRequest(session: Session, id: string, input: UpdateBuyerRequestInput): Promise<BuyerRequest> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const parsed = updateBuyerRequestSchema.parse(input);
  const supabase = await getSupabaseAuthenticated();

  const { data: existing } = await supabase
    .from("buyer_request")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!existing) throw new NotFoundError("Buyer request not found");
  const request = existing as BuyerRequest;
  if (request.profile_id !== session.profile.id) throw new AuthorizationError("You do not own this request", 403);

  const updateValue: BuyerRequestUpdate = parsed;
  const { data, error } = await supabase
    .from("buyer_request")
    .update(updateValue)
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) throw new Error(`Failed to update: ${error.message}`);
  return data as BuyerRequest;
}

export async function deleteBuyerRequest(session: Session, id: string): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseAuthenticated();

  const { data: existing } = await supabase
    .from("buyer_request")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!existing) throw new NotFoundError("Buyer request not found");
  const request = existing as BuyerRequest;
  if (request.profile_id !== session.profile.id) throw new AuthorizationError("You do not own this request", 403);

  if (!canTransition(request.status, "deleted")) {
    throw new AuthorizationError(`Cannot delete a ${request.status} request`, 422);
  }

  const { error } = await supabase
    .from("buyer_request")
    .update({ status: "deleted" })
    .eq("id", id);

  if (error) throw new Error(`Failed to delete: ${error.message}`);
}

export async function pauseBuyerRequest(session: Session, id: string): Promise<BuyerRequest> {
  return updateStatus(session, id, "paused");
}

export async function fulfillBuyerRequest(session: Session, id: string): Promise<BuyerRequest> {
  return updateStatus(session, id, "fulfilled");
}

export async function extendBuyerRequestExpiry(requestId: string, newExpiresAt: string): Promise<void> {
  const serviceRole = await getSupabaseServiceRole();
  const { error } = await serviceRole
    .from("buyer_request")
    .update({ status: "active", expires_at: newExpiresAt })
    .eq("id", requestId);
  if (error) {
    throw new Error(`Failed to extend buyer request expiry: ${error.message}`);
  }
}

export async function renewBuyerRequest(session: Session, id: string): Promise<BuyerRequest> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseAuthenticated();
  const serviceRole = await getSupabaseServiceRole();

  const { data: existing } = await supabase
    .from("buyer_request")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!existing) throw new NotFoundError("Buyer request not found");
  const request = existing as BuyerRequest;
  if (request.profile_id !== session.profile.id) throw new AuthorizationError("You do not own this request", 403);

  if (!canTransition(request.status, "active")) {
    throw new AuthorizationError(`Cannot renew a ${request.status} request`, 422);
  }

  const { data: config } = await serviceRole
    .from("pricing_config")
    .select("value")
    .eq("key", "buyer_request_renewal_fee")
    .maybeSingle();

  const fee = Number((config as { value: string } | null)?.value ?? "0");

  if (fee > 0) {
    throw new Error("Paid buyer request renewal is not yet implemented. Set buyer_request_renewal_fee to 0 for free renewal.");
  }

  const newExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase
    .from("buyer_request")
    .update({ status: "active", expires_at: newExpiry })
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) throw new Error(`Failed to renew: ${error.message}`);
  return data as BuyerRequest;
}

async function updateStatus(session: Session, id: string, status: BuyerRequest["status"]): Promise<BuyerRequest> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseAuthenticated();

  const { data: existing } = await supabase
    .from("buyer_request")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!existing) throw new NotFoundError("Buyer request not found");
  const request = existing as BuyerRequest;
  if (request.profile_id !== session.profile.id) throw new AuthorizationError("You do not own this request", 403);

  if (!canTransition(request.status, status)) {
    throw new AuthorizationError(`Cannot transition from ${request.status} to ${status}`, 422);
  }

  const { data, error } = await supabase
    .from("buyer_request")
    .update({ status })
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) throw new Error(`Failed to update status: ${error.message}`);
  return data as BuyerRequest;
}

export async function getMyBuyerRequests(session: Session): Promise<BuyerRequest[]> {
  if (!session.profile) return [];
  const supabase = await getSupabaseAuthenticated();
  const { data } = await supabase
    .from("buyer_request")
    .select("*")
    .eq("profile_id", session.profile.id)
    .neq("status", "deleted")
    .order("created_at", { ascending: false });
  return (data as BuyerRequest[] | null) ?? [];
}

export async function getActiveBuyerRequests(limit = 20, offset = 0): Promise<BuyerRequest[]> {
  const supabase = await getSupabasePublic();
  const { data } = await supabase
    .from("buyer_request")
    .select("*")
    .eq("status", "active")
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);
  return (data as BuyerRequest[] | null) ?? [];
}
export type PublicBuyerRequest = BuyerRequest & {
  category_name: string;
  county_name: string | null;
  buyer_name: string | null;
};

export async function getPublicBuyerRequests(limit = 24): Promise<PublicBuyerRequest[]> {
  const supabase = await getSupabasePublic();
  const { data } = await supabase
    .from("buyer_request")
    .select(
      `
        *,
        category:category_id ( name ),
        county:county_id ( name ),
        profile:profile_id ( full_name )
      `,
    )
    .eq("status", "active")
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(limit);

  if (!data) return [];

  return (data as unknown[]).map((row) => {
    const r = row as Record<string, unknown>;
    const category = r.category as { name: string } | null;
    const county = r.county as { name: string } | null;
    const profile = r.profile as { full_name: string | null } | null;
    return {
      id: r.id as string,
      profile_id: r.profile_id as string,
      category_id: r.category_id as string,
      title: r.title as string,
      description: r.description as string | null,
      quantity: r.quantity as number | null,
      quantity_unit: r.quantity_unit as string | null,
      minimum_budget: r.minimum_budget as number | null,
      maximum_budget: r.maximum_budget as number | null,
      county_id: r.county_id as string | null,
      locality: r.locality as string | null,
      status: r.status as BuyerRequest["status"],
      expires_at: r.expires_at as string,
      created_at: r.created_at as string,
      updated_at: r.updated_at as string,
      category_name: category?.name ?? "General",
      county_name: county?.name ?? null,
      buyer_name: profile?.full_name ?? null,
    };
  });
}