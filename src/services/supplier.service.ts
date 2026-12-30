import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { getSupabasePublic } from "@/lib/supabase/public";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { addCapability } from "@/services/capability.service";
import { supplierOnboardingSchema } from "@/schemas/onboarding.schema";
import type { SupplierOnboardingInput } from "@/types/supplier.types";
import type { SupplierProfile, SupplierStorefront, SupplierProductSummary } from "@/types/supplier.types";
import type { Database } from "@/types/database.types";
import type { Session } from "@/types/auth.types";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";
import type { ListingSummary } from "@/types/search.types";

type BusinessProfileInsert = Database["public"]["Tables"]["business_profile"]["Insert"];
type OrganisationInsert = Database["public"]["Tables"]["organisation"]["Insert"];
type ProfileUpdate = Database["public"]["Tables"]["profile"]["Update"];

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export async function onboardSupplier(
  session: Session,
  input: SupplierOnboardingInput,
): Promise<{ profileId: string }> {
  if (!session.profile) throw new AuthorizationError("Profile required to onboard as supplier", 400);
  const parsed = supplierOnboardingSchema.parse(input);

  const supabase = await getSupabaseServiceRole();
  const profileId = session.profile.id;

  const profileUpdate: ProfileUpdate = {
    full_name: parsed.full_name,
    phone_number: parsed.phone_number,
    email: parsed.email ?? null,
    county_id: parsed.county_id,
    locality: parsed.locality ?? null,
    account_type: "business",
    onboarding_completed: true,
  };

  const { error: profileError } = await supabase
    .from("profile")
    .update(profileUpdate)
    .eq("id", profileId);

  if (profileError) throw new Error(`Failed to update profile: ${profileError.message}`);

  const businessInsert: BusinessProfileInsert = {
    profile_id: profileId,
    business_name: parsed.business_name,
    business_type: parsed.business_type ?? null,
    business_phone: parsed.business_phone,
    business_email: parsed.business_email,
    business_location: parsed.business_location,
    business_description: parsed.business_description ?? null,
  };

  const { error: businessError } = await supabase
    .from("business_profile")
    .upsert(businessInsert, { onConflict: "profile_id" });

  if (businessError) throw new Error(`Failed to save business profile: ${businessError.message}`);

  await addCapability(profileId, "supplier");

  if (input.create_organisation) {
    const orgSlug = `${slugify(parsed.business_name)}-${profileId.slice(0, 8)}`;
    const orgInsert: OrganisationInsert = {
      name: parsed.business_name,
      slug: orgSlug,
      organisation_type: "supplier",
      description: parsed.business_description ?? null,
      email: parsed.business_email,
      phone: parsed.business_phone,
      location_text: parsed.business_location ?? null,
      business_type: parsed.business_type ?? null,
      created_by: profileId,
      status: "active",
      verification_status: "unverified",
      metadata: {} as NonNullable<Database["public"]["Tables"]["organisation"]["Insert"]["metadata"]>,
    };

    const { data: orgData, error: orgError } = await supabase
      .from("organisation")
      .insert(orgInsert)
      .select("id")
      .single();

    if (orgError) throw new Error(`Failed to create organisation: ${orgError.message}`);

    const { error: linkError } = await supabase
      .from("profile")
      .update({ organisation_id: orgData.id })
      .eq("id", profileId);

    if (linkError) throw new Error(`Failed to link organisation: ${linkError.message}`);
  }

  return { profileId };
}

export async function getSupplierProfile(profileId: string): Promise<SupplierProfile | null> {
  const supabase = await getSupabaseServiceRole();

  const { data: profile } = await supabase
    .from("profile")
    .select("id, full_name, profile_image_url, phone_number, email, county_id, locality, organisation_id, created_at")
    .eq("id", profileId)
    .maybeSingle();

  if (!profile) return null;

  const { data: business } = await supabase
    .from("business_profile")
    .select("*")
    .eq("profile_id", profileId)
    .maybeSingle();

  const { data: capabilities } = await supabase
    .from("user_capability")
    .select("capability")
    .eq("profile_id", profileId)
    .eq("capability", "supplier");

  if (!capabilities || capabilities.length === 0) return null;

  return {
    profile_id: profileId,
    full_name: profile.full_name,
    profile_image_url: profile.profile_image_url,
    phone_number: profile.phone_number,
    email: profile.email,
    county_id: profile.county_id,
    locality: profile.locality,
    business_profile: (business as SupplierProfile["business_profile"]) ?? null,
    organisation_id: profile.organisation_id,
    supplied_category_ids: [],
    verification_status: business?.verification_status ?? "unverified",
  };
}

export async function getSupplierStorefront(profileId: string): Promise<SupplierStorefront | null> {
  const supabase = await getSupabasePublic();

  const { data: profile } = await supabase
    .from("profile_public")
    .select("id, full_name, profile_image_url, locality, county_id, created_at")
    .eq("id", profileId)
    .maybeSingle();

  if (!profile) return null;

  const { data: business } = await supabase
    .from("business_profile_public")
    .select("id, profile_id, business_name, business_description, business_logo_url, business_location, business_type, verification_status, created_at")
    .eq("profile_id", profileId)
    .maybeSingle();

  if (!business) return null;

  const { data: capabilities } = await supabase
    .from("user_capability")
    .select("capability")
    .eq("profile_id", profileId)
    .eq("capability", "supplier");

  if (!capabilities || capabilities.length === 0) return null;

  let countyName: string | null = null;
  if (profile.county_id) {
    const { data: county } = await supabase
      .from("county")
      .select("name")
      .eq("id", profile.county_id)
      .maybeSingle();
    countyName = county?.name ?? null;
  }

  const now = new Date().toISOString();
  const { data: listings } = await supabase
    .from("listing")
    .select(`
      id,
      slug,
      title,
      price,
      price_unit,

      condition,
      is_featured,
      created_at,
      category:category_id ( id, name, slug ),
      seller:seller_profile_id ( id, account_type ),
      location:location_id ( name )
    `)
    .eq("seller_profile_id", profileId)
    .eq("status", "active")
    .eq("moderation_status", "approved")
    .or(`expires_at.is.null,expires_at.gt.${now}`)
    .order("created_at", { ascending: false })
    .limit(24);

  const listingIds = (listings ?? []).map((l) => (l as { id: string }).id);
  const { data: mediaRows } = listingIds.length > 0
    ? await supabase
        .from("entity_media")
        .select("entity_id, public_url, is_primary, display_order")
        .eq("entity_type", "listing")
        .in("entity_id", listingIds)
    : { data: null };

  const mediaByListing = new Map<string, Array<{ public_url: string | null; is_primary: boolean; display_order: number }>>();
  for (const m of mediaRows ?? []) {
    const row = m as { entity_id: string; public_url: string | null; is_primary: boolean; display_order: number };
    const arr = mediaByListing.get(row.entity_id) ?? [];
    arr.push({ public_url: row.public_url, is_primary: row.is_primary, display_order: row.display_order });
    mediaByListing.set(row.entity_id, arr);
  }

  const products: ListingSummary[] = (listings ?? []).map((row) => {
    const r = row as {
      id: string;
      slug: string;
      title: string;
      price: number | null;
      price_unit: string | null;
      condition: string;
      is_featured: boolean;
      created_at: string;
      category: { id: string; name: string; slug: string } | null;
      seller: { id: string; account_type: string } | null;
      location: { name: string } | null;
    };
    const images = mediaByListing.get(r.id) ?? [];
    const primaryImage = images.find((img) => img.is_primary) ?? images[0];
    return {
      id: r.id,
      slug: r.slug,
      title: r.title,
      price: r.price !== null ? Number(r.price) : null,
      price_unit: r.price_unit,
      price_type: "fixed" as const,
      custom_category: null,
      display_category_name: r.category?.name ?? "",
      category_id: r.category?.id ?? null,
      category_name: r.category?.name ?? null,
      category_slug: r.category?.slug ?? null,
      county_name: r.location?.name ?? null,
      locality: null,
      seller_type: r.seller?.account_type ?? "business",
      seller_profile_id: r.seller?.id ?? "",
      is_featured: r.is_featured,
      primary_image_url: primaryImage?.public_url ?? null,
      condition: r.condition,
      created_at: r.created_at,
      description: null,
      seller_name: null,
      seller_avatar_url: null,
      comment_count: 0,
      favorite_count: 0,
      dislike_count: 0,
    };
  });

  const categoryMap = new Map<string, { id: string; name: string; slug: string }>();
  for (const p of products) {
    if (p.category_id && p.category_name && p.category_slug) {
      categoryMap.set(p.category_id, { id: p.category_id, name: p.category_name, slug: p.category_slug });
    }
  }

  return {
    profile_id: profileId,
    business_name: business.business_name ?? "",
    business_description: business.business_description,
    business_logo_url: business.business_logo_url,
    business_phone: null,
    business_email: null,
    business_location: business.business_location,
    business_type: business.business_type,
    verification_status: business.verification_status ?? "unverified",
    full_name: profile.full_name,
    profile_image_url: profile.profile_image_url,
    locality: profile.locality,
    county_name: countyName,
    member_since: profile.created_at ?? new Date().toISOString(),
    products,
    product_categories: Array.from(categoryMap.values()),
  };
}

export async function getSupplierProducts(session: Session): Promise<SupplierProductSummary[]> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);

  const supabase = await getSupabaseAuthenticated();
  const { data, error } = await supabase
    .from("listing")
    .select(`
      id,
      slug,
      title,
      reference,
      price,
      price_unit,
      status,
      moderation_status,
      views_count,
      created_at,
      expires_at,
      category:category_id ( id, name )
    `)
    .eq("seller_profile_id", session.profile.id)
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Failed to fetch supplier products: ${error.message}`);

  return (data ?? []).map((row) => {
    const r = row as {
      id: string;
      slug: string;
      title: string;
      reference: string;
      price: number;
      price_unit: string | null;
      status: string;
      moderation_status: string;
      views_count: number;
      created_at: string;
      expires_at: string | null;
      category: { id: string; name: string } | null;
    };
    return {
      id: r.id,
      slug: r.slug,
      title: r.title,
      reference: r.reference,
      price: Number(r.price),
      price_unit: r.price_unit,
      status: r.status,
      moderation_status: r.moderation_status,
      views_count: r.views_count,
      category_id: r.category?.id ?? "",
      category_name: r.category?.name ?? "",
      created_at: r.created_at,
      expires_at: r.expires_at,
    };
  });
}

export async function getSupplierStats(session: Session): Promise<{
  active: number;
  pending: number;
  expired: number;
  totalViews: number;
}> {
  const products = await getSupplierProducts(session);
  return {
    active: products.filter((p) => p.status === "active").length,
    pending: products.filter((p) => p.status === "pending_review" || p.status === "awaiting_payment").length,
    expired: products.filter((p) => p.status === "expired").length,
    totalViews: products.reduce((sum, p) => sum + p.views_count, 0),
  };
}

export async function isSupplier(profileId: string): Promise<boolean> {
  const supabase = await getSupabaseServiceRole();
  const { data } = await supabase
    .from("user_capability")
    .select("id")
    .eq("profile_id", profileId)
    .eq("capability", "supplier")
    .maybeSingle();
  return data !== null;
}

export async function requireSupplier(session: Session): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const has = await isSupplier(session.profile.id);
  if (!has) throw new AuthorizationError("Supplier capability required", 403);
}

export async function getSupplierByBusinessProfileId(businessProfileId: string): Promise<SupplierProfile | null> {
  const supabase = await getSupabaseServiceRole();
  const { data: business } = await supabase
    .from("business_profile")
    .select("profile_id")
    .eq("id", businessProfileId)
    .maybeSingle();

  if (!business) throw new NotFoundError("Business profile not found");
  return getSupplierProfile(business.profile_id);
}