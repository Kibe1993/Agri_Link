import { getSupabasePublic } from "@/lib/supabase/public";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import type { CreditPackage } from "@/types/payment.types";
import type { Session } from "@/types/auth.types";
import { NotFoundError, AuthorizationError } from "@/types/auth.types";

export async function getCreditPackages(bracketId?: string): Promise<CreditPackage[]> {
  const supabase = await getSupabasePublic();
  let query = supabase
    .from("credit_package")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (bracketId) {
    query = query.eq("bracket_id", bracketId);
  }

  const { data, error } = await query;
  if (error) throw new Error(`Failed to load credit packages: ${error.message}`);
  return (data as CreditPackage[] | null) ?? [];
}

export async function getCreditPackageById(id: string): Promise<CreditPackage | null> {
  const supabase = await getSupabasePublic();
  const { data } = await supabase
    .from("credit_package")
    .select("*")
    .eq("id", id)
    .eq("is_active", true)
    .maybeSingle();
  return (data as CreditPackage | null) ?? null;
}

export async function validateCreditPackage(
  id: string,
): Promise<{ credits: number; price: number; currency: string }> {
  const pkg = await getCreditPackageById(id);
  if (!pkg) throw new NotFoundError("Credit package not found or inactive");
  return { credits: pkg.credits, price: pkg.price, currency: pkg.currency };
}

export async function createCreditPackage(
  session: Session,
  input: {
    bracket_id: string;
    credits: number;
    price: number;
    display_name: string;
    currency?: string;
    sort_order?: number;
  },
): Promise<CreditPackage> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseServiceRole();
  const { data, error } = await supabase
    .from("credit_package")
    .insert({
      bracket_id: input.bracket_id,
      credits: input.credits,
      price: input.price,
      display_name: input.display_name,
      currency: input.currency ?? "KES",
      sort_order: input.sort_order ?? 0,
      updated_by: session.profile.id,
    })
    .select()
    .single();
  if (error) throw new Error(`Failed to create credit package: ${error.message}`);
  return data as CreditPackage;
}

export async function updateCreditPackage(
  session: Session,
  id: string,
  input: Partial<{
    credits: number;
    price: number;
    display_name: string;
    currency: string;
    sort_order: number;
    is_active: boolean;
  }>,
): Promise<CreditPackage> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseServiceRole();
  const { data, error } = await supabase
    .from("credit_package")
    .update({
      ...input,
      updated_by: session.profile.id,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(`Failed to update credit package: ${error.message}`);
  return data as CreditPackage;
}

export async function getAllCreditPackagesForAdmin(): Promise<CreditPackage[]> {
  const supabase = await getSupabaseServiceRole();
  const { data, error } = await supabase
    .from("credit_package")
    .select("*")
    .order("bracket_id", { ascending: true })
    .order("sort_order", { ascending: true });
  if (error) throw new Error(`Failed to load credit packages: ${error.message}`);
  return (data as CreditPackage[] | null) ?? [];
}