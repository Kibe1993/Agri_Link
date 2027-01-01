import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { getSupabasePublic } from "@/lib/supabase/public";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createDraftSchema, updateListingSchema, validateAttributesAgainstCategory, getAllowedEditFields } from "@/schemas/listing.schema";
import type { CreateDraftInput, UpdateListingInput } from "@/schemas/listing.schema";
import type { Listing, ListingImage, ListingStatusHistory } from "@/types/listing.types";

import type { Database } from "@/types/database.types";
import type { Session } from "@/types/auth.types";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";
import { getCategoryWithAttributes } from "@/services/category.service";
import { canTransition, InvalidTransitionError } from "@/lib/listing-state-machine";
import { classifyListing, persistClassification, detectMaterialChange } from "@/services/commercial-classification.service";
import { transitionListingState } from "@/services/listing-state.service";
import { getStorageAdapter } from "@/lib/storage/storage-adapter.factory";
import { logInfo, logError } from "@/lib/logger";
import { enqueueStorageOrphan } from "./storage-orphan.service";
import type { PostingActivity } from "@/types/unified-profile.types";
import { getTokenRate } from "@/services/pricing-bracket.service";
import { getCredits } from "@/services/credit.service";
import { getActiveSubscription } from "@/services/subscription.service";
import { createNotification } from "@/services/notification.service";

type ListingInsert = Database["public"]["Tables"]["listing"]["Insert"];
type ListingUpdate = Database["public"]["Tables"]["listing"]["Update"];
type StatusHistoryInsert = Database["public"]["Tables"]["listing_status_history"]["Insert"];

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

async function generateUniqueSlug(supabase: SupabaseClient<Database, "public">, baseSlug: string): Promise<string> {
  let slug = baseSlug || "listing";
  let suffix = 0;
  for (;;) {
    const { data } = await supabase.from("listing").select("id").eq("slug", slug).maybeSingle();
    if (!data) return slug;
    suffix++;
    slug = `${baseSlug}-${suffix}`;
    if (suffix > 100) return `${baseSlug}-${Date.now()}`;
  }
}

async function generateReference(supabase: SupabaseClient<Database, "public">): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const seq = String(Date.now()).slice(-6) + String(Math.floor(Math.random() * 1000)).padStart(3, "0");
    const reference = `AGL-${seq}`;
    const { data } = await supabase.from("listing").select("id").eq("reference", reference).maybeSingle();
    if (!data) return reference;
  }
  return `AGL-${Date.now()}`;
}

export async function createDraft(session: Session, input: CreateDraftInput): Promise<Listing> {
  if (!session.profile) throw new AuthorizationError("Profile required to create listings", 400);
  const parsed = createDraftSchema.parse(input);

  // Validate attributes against category only when a predefined category is selected
  if (parsed.category_id) {
    const categoryWithAttrs = await getCategoryWithAttributes(parsed.category_id);
    const attrValidation = validateAttributesAgainstCategory(parsed.attributes, categoryWithAttrs.attributes);
    if (!attrValidation.valid) {
      throw new AuthorizationError(`Invalid attributes: ${attrValidation.errors.join(", ")}`, 422);
    }
  }

  // Reject custom categories that exactly match an existing category name (case-insensitive)
  if (parsed.custom_category) {
    const adminClient0 = await getSupabaseServiceRole();
    const { data: existingCat } = await adminClient0
      .from("category")
      .select("id, name")
      .ilike("name", parsed.custom_category)
      .maybeSingle();
    if (existingCat) {
      throw new AuthorizationError(
        `A category named "${parsed.custom_category}" already exists. Please select it from the category list.`,
        422,
      );
    }
  }

  const supabase = await getSupabaseAuthenticated();
  const adminClient = await getSupabaseServiceRole();

  // Dedup: if the user already has a draft created in the last 30 seconds,
  // return it instead of creating a duplicate.  This prevents race conditions
  // from double-taps on "Next" or "Save Draft" that bypass client-side guards.
  {
    const { data: recentDraft } = await adminClient
      .from("listing")
      .select("*")
      .eq("seller_profile_id", session.profile.id)
      .eq("status", "draft")
      .gt("created_at", new Date(Date.now() - 30_000).toISOString())
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (recentDraft) {
      return recentDraft as unknown as Listing;
    }
  }

  const baseSlug = slugify(parsed.title);

  const maxRetries = 3;
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const slug = await generateUniqueSlug(adminClient, baseSlug);
    const reference = await generateReference(adminClient);

    const insertValue = {
      seller_profile_id: session.profile.id,
      category_id: parsed.category_id ?? null,
      custom_category: parsed.custom_category ?? null,
      posting_activity: parsed.activity ?? null,
      title: parsed.title,
      slug,
      reference,
      description: parsed.description ?? null,
      price: parsed.price ?? null,
      price_type: parsed.price_type,
      price_unit: parsed.price_unit ?? null,
      quantity_available: parsed.quantity_available ?? null,
      quantity_unit: parsed.quantity_unit ?? null,
      condition: parsed.condition,
      location_id: parsed.location_id ?? session.profile.county_id ?? null,
      attributes: parsed.attributes as unknown as ListingInsert["attributes"],
      status: "draft",
      publication_state: "draft",
      payment_state: "unpaid",
      contact_preferences: parsed.contact_preferences ?? { telephone: true, whatsapp: true },
    } as unknown as ListingInsert;

    const { data, error } = await adminClient
      .from("listing")
      .insert(insertValue)
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505" && attempt < maxRetries - 1) continue;
      console.error("[listing.service] createDraft insert failed:", { code: error.code, message: error.message, constraint: error.details });
      throw new Error(`Failed to create draft: ${error.message}`);
    }
    return data as unknown as Listing;
  }

  throw new Error("Failed to create draft after maximum retries");
}

export async function updateListing(session: Session, listingId: string, input: UpdateListingInput): Promise<Listing> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const parsed = updateListingSchema.parse(input);

  const supabase = await getSupabaseAuthenticated();

  const { data: existing, error: fetchError } = await supabase
    .from("listing")
    .select("*")
    .eq("id", listingId)
    .maybeSingle();

  if (fetchError || !existing) throw new NotFoundError("Listing not found");
  const listing = existing as unknown as Listing;

  if (listing.seller_profile_id !== session.profile.id) {
    throw new AuthorizationError("You do not own this listing", 403);
  }

  const allowedFields = getAllowedEditFields(listing.status);
  if (allowedFields === null) {
    throw new AuthorizationError(
      `Cannot edit listing in "${listing.status}" status`,
      422,
    );
  }

  const attemptedFields = Object.keys(parsed).filter(
    (key) => parsed[key as keyof typeof parsed] !== undefined,
  );
  const disallowed = attemptedFields.filter((field) => !allowedFields.has(field));
  if (disallowed.length > 0) {
    throw new AuthorizationError(
      `Cannot edit ${disallowed.join(", ")} in "${listing.status}" status`,
      422,
    );
  }

  if (parsed.attributes && parsed.category_id) {
    const categoryWithAttrs = await getCategoryWithAttributes(parsed.category_id);
    const attrValidation = validateAttributesAgainstCategory(parsed.attributes, categoryWithAttrs.attributes);
    if (!attrValidation.valid) {
      throw new AuthorizationError(`Invalid attributes: ${attrValidation.errors.join(", ")}`, 422);
    }
  } else if (parsed.attributes && listing.category_id) {
    const categoryWithAttrs = await getCategoryWithAttributes(listing.category_id);
    const attrValidation = validateAttributesAgainstCategory(parsed.attributes, categoryWithAttrs.attributes);
    if (!attrValidation.valid) {
      throw new AuthorizationError(`Invalid attributes: ${attrValidation.errors.join(", ")}`, 422);
    }
  }

  const updateValue = {
    ...parsed,
    attributes: parsed.attributes as unknown as ListingUpdate["attributes"],
    category_id: parsed.category_id ?? null,
    price: parsed.price ?? null,
  } as unknown as ListingUpdate;


  const { data, error } = await supabase
    .from("listing")
    .update(updateValue)
    .eq("id", listingId)
    .select("*")
    .single();

  if (error || !data) throw new Error(`Failed to update listing: ${error?.message ?? "unknown"}`);
  const updatedListing = data as unknown as Listing;

  // V5 fix: Reclassify on material change (category/title/description).
  // If the category changed, the bracket may need updating.
  if (parsed.category_id && parsed.category_id !== listing.category_id) {
    try {
      await reclassifyIfMaterialChange(
        listingId,
        {
          category_id: listing.category_id ?? "",
          title: listing.title,
          description: listing.description,
        },
        {
          category_id: parsed.category_id,
          title: parsed.title ?? listing.title,
          description: parsed.description ?? listing.description,
        },
        (listing.posting_activity ?? "other") as PostingActivity,
      );
    } catch (reclassifyError) {
      // Log but don't fail the update — reclassification is best-effort.
      // The listing keeps its old bracket; admin can reclassify manually.
      console.error("listing.reclassify_failed", {
        listing_id: listingId,
        error: reclassifyError instanceof Error ? reclassifyError.message : String(reclassifyError),
      });
    }
  }

  return updatedListing;
}

export async function getListingById(session: Session, listingId: string): Promise<Listing> {
  const supabase = await getSupabaseAuthenticated();
  const { data, error } = await supabase
    .from("listing")
    .select("*")
    .eq("id", listingId)
    .maybeSingle();

  if (error || !data) throw new NotFoundError("Listing not found");
  const listing = data as unknown as Listing;

  if (listing.seller_profile_id !== session.profile?.id) {
    throw new AuthorizationError("You do not own this listing", 403);
  }
  return listing;
}

export async function getListingImages(listingId: string): Promise<ListingImage[]> {
  const supabase = await getSupabaseAuthenticated();
  const { data } = await supabase
    .from("entity_media")
    .select("id, entity_id, storage_path, public_url, thumbnail_url, display_order, is_primary, created_at")
    .eq("entity_type", "listing")
    .eq("entity_id", listingId)
    .order("display_order", { ascending: true });
  return ((data ?? []) as Array<{
    id: string;
    entity_id: string;
    storage_path: string;
    public_url: string | null;
    thumbnail_url: string | null;
    display_order: number;
    is_primary: boolean;
    created_at: string;
  }>).map((row) => ({
    id: row.id,
    listing_id: row.entity_id,
    storage_path: row.storage_path,
    image_url: row.public_url,
    thumbnail_url: row.thumbnail_url,
    display_order: row.display_order,
    is_primary: row.is_primary,
    created_at: row.created_at,
  }));
}

export async function deleteListing(session: Session, listingId: string): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseAuthenticated();

  const { data: existing } = await supabase
    .from("listing")
    .select("*")
    .eq("id", listingId)
    .maybeSingle();

  if (!existing) throw new NotFoundError("Listing not found");
  const listing = existing as unknown as Listing;

  if (listing.seller_profile_id !== session.profile.id) {
    throw new AuthorizationError("You do not own this listing", 403);
  }

  // Media cleanup: fetch all entity_media, delete Cloudinary binaries, then delete rows
  const { data: mediaRows } = await supabase
    .from("entity_media")
    .select("id, storage_path")
    .eq("entity_type", "listing")
    .eq("entity_id", listingId);

  if (mediaRows && mediaRows.length > 0) {
    const adapter = getStorageAdapter();
    for (const row of mediaRows as Array<{ id: string; storage_path: string }>) {
      try {
        await adapter.deleteAsset(row.storage_path);
      } catch (err) {
        logError("listing.delete.media_binary_failed", {
          listing_id: listingId,
          storage_path: row.storage_path,
          error: err instanceof Error ? err.message : String(err),
        });
        await enqueueStorageOrphan({
          storagePath: row.storage_path,
          entityType: "listing",
          entityId: listingId,
        });
      }
    }

    const { error: mediaDeleteError } = await supabase
      .from("entity_media")
      .delete()
      .eq("entity_type", "listing")
      .eq("entity_id", listingId);

    if (mediaDeleteError) {
      logError("listing.delete.media_rows_failed", {
        listing_id: listingId,
        error: mediaDeleteError.message,
      });
    }
  }

  // Soft-delete: set deleted_at instead of hard delete
  const { error } = await supabase
    .from("listing")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", listingId);

  if (error) throw new Error(`Failed to delete listing: ${error.message}`);

  logInfo("listing.delete.completed", {
    listing_id: listingId,
    profile_id: session.profile.id,
    media_count: mediaRows?.length ?? 0,
  });
}

export async function recordStatusChange(
  listingId: string,
  fromStatus: Listing["status"] | null,
  toStatus: Listing["status"],
  changedBy: string,
  reason?: string,
): Promise<void> {
  const supabase = await getSupabaseServiceRole();
  const historyEntry: StatusHistoryInsert = {
    listing_id: listingId,
    from_status: fromStatus,
    to_status: toStatus,
    changed_by: changedBy,
    reason: reason ?? null,
  };
  const { error } = await supabase.from("listing_status_history").insert(historyEntry);
  if (error) throw new Error(`Failed to record status change: ${error.message}`);
}

export async function getSellerListings(session: Session): Promise<Listing[]> {
  if (!session.profile) return [];
  const supabase = await getSupabaseAuthenticated();
  const { data } = await supabase
    .from("listing")
    .select("*")
    .eq("seller_profile_id", session.profile.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  return (data as unknown as Listing[] | null) ?? [];
}

export async function getStatusHistory(listingId: string): Promise<ListingStatusHistory[]> {
  const supabase = await getSupabaseAuthenticated();
  const { data } = await supabase
    .from("listing_status_history")
    .select("*")
    .eq("listing_id", listingId)
    .order("created_at", { ascending: false });
  return (data as ListingStatusHistory[] | null) ?? [];
}
export async function transitionStatus(
  session: Session,
  listingId: string,
  to: Listing["status"],
  reason?: string,
): Promise<Listing> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const authClient = await getSupabaseAuthenticated();

  const { data: existing } = await authClient
    .from("listing")
    .select("*")
    .eq("id", listingId)
    .maybeSingle();

  if (!existing) throw new NotFoundError("Listing not found");
  const listing = existing as unknown as Listing;

  if (listing.seller_profile_id !== session.profile.id) {
    throw new AuthorizationError("You do not own this listing", 403);
  }

  if (!canTransition(listing.status, to)) {
    throw new InvalidTransitionError(listing.status, to);
  }

  const serviceClient = await getSupabaseServiceRole();
  const { error: rpcError } = await serviceClient.rpc("transition_listing_status", {
    p_listing_id: listingId,
    p_new_status: to,
    p_actor: session.clerkUserId,
    p_reason: reason ?? undefined,
  });

  if (rpcError) throw new Error(`Failed to transition status: ${rpcError.message}`);

  const { data, error } = await serviceClient
    .from("listing")
    .select("*")
    .eq("id", listingId)
    .single();

  if (error || !data) throw new Error(`Failed to fetch updated listing: ${error?.message ?? "unknown"}`);
  return data as unknown as Listing;
}

export async function markSold(session: Session, listingId: string): Promise<Listing> {
  const listing = await transitionStatus(session, listingId, "sold", "Marked as sold");
  const supabase = await getSupabaseAuthenticated();
  await supabase
    .from("listing")
    .update({ sold_at: new Date().toISOString() })
    .eq("id", listingId);
  return listing;
}

export async function pauseListing(session: Session, listingId: string): Promise<Listing> {
  return transitionStatus(session, listingId, "paused", "Paused by seller");
}

export async function reactivateListing(session: Session, listingId: string): Promise<Listing> {
  return transitionStatus(session, listingId, "active", "Reactivated by seller");
}

export async function renewListing(session: Session, listingId: string): Promise<Listing> {
  return transitionStatus(session, listingId, "awaiting_payment", "Renewal requested");
}

export async function confirmAvailability(session: Session, listingId: string): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseAuthenticated();

  const { data: existing } = await supabase
    .from("listing")
    .select("*")
    .eq("id", listingId)
    .maybeSingle();

  if (!existing) throw new NotFoundError("Listing not found");
  const listing = existing as unknown as Listing;

  if (listing.seller_profile_id !== session.profile.id) {
    throw new AuthorizationError("You do not own this listing", 403);
  }

  const { error } = await supabase
    .from("listing")
    .update({ last_availability_confirmed_at: new Date().toISOString() })
    .eq("id", listingId);

  if (error) throw new Error(`Failed to confirm availability: ${error.message}`);
}

export type PublicationCheck = {
  passed: boolean;
  reasons: string[];
};

export async function evaluatePublicationConditions(
  listing: Listing,
  session: Session,
): Promise<PublicationCheck> {
  const reasons: string[] = [];

  if (!session.profile?.is_active) reasons.push("Seller account is not active");
  if (!listing.title || listing.title.length < 3) reasons.push("Title is incomplete");
  if (!listing.description) reasons.push("Description is missing");
  const priceType = (listing as { price_type?: string | null }).price_type ?? "fixed";
  if (priceType === "fixed" && (listing.price === null || listing.price <= 0)) reasons.push("Price must be positive");
  if (listing.status === "suspended") reasons.push("Listing is suspended");
  if (listing.status === "sold") reasons.push("Listing is already sold");
  if (listing.status === "expired") reasons.push("Listing has expired");

  const supabase = await getSupabaseAuthenticated();
  const { data: payment } = await supabase
    .from("payment")
    .select("id")
    .eq("listing_id", listing.id)
    .eq("payment_purpose", "listing_fee")
    .eq("status", "successful")
    .maybeSingle();

  if (!payment) reasons.push("Listing fee has not been paid");

  return {
    passed: reasons.length === 0,
    reasons,
  };
}
export async function classifyAndPersistListing(
  listingId: string,
  categoryId: string,
  activity: PostingActivity,
  content?: { title?: string; description?: string },
): Promise<void> {
  const classification = await classifyListing(categoryId, activity, content);
  await persistClassification(listingId, classification);
}

export async function reclassifyIfMaterialChange(
  listingId: string,
  oldListing: { category_id: string; title: string; description: string | null },
  newListing: { category_id: string; title: string; description: string | null },
  activity: PostingActivity,
): Promise<{ reclassified: boolean }> {
  const change = detectMaterialChange(oldListing, newListing);
  if (!change.isMaterial) return { reclassified: false };
  await classifyAndPersistListing(listingId, newListing.category_id, activity, {
    title: newListing.title,
    description: newListing.description ?? undefined,
  });
  return { reclassified: true };
}

export async function transitionListingState5D(
  session: Session,
  listingId: string,
  update: {
    paymentState?: import("@/types/unified-profile.types").PaymentState;
    entitlementState?: import("@/types/unified-profile.types").EntitlementState;
    verificationState?: import("@/types/unified-profile.types").VerificationState;
    moderationState?: string;
    publicationState?: import("@/types/unified-profile.types").PublicationState;
  },
  reason?: string,
): Promise<unknown> {
  return transitionListingState(session, listingId, update, reason);
}
// ── Enrichment helper (T2.1) ─────────────────────────────────────
// Extracted from /api/posts/create inline logic. Used by both
// /api/listings POST (T2.2) and /api/posts/create alias (T2.4).

export interface EnrichedListingResponse {
  listing: Listing;
  classification: Awaited<ReturnType<typeof classifyListing>>;
  pricingPreview: { tokenRate: number; creditCost: number; currency: string; bracket: unknown } | null;
  paymentRequired: boolean;
  paymentOptions: {
    creditsAvailable: number;
    creditCost: number;
    subscriptionActive: boolean;
  };
}

export async function enrichCreatedListing(
  session: Session,
  listing: Listing,
  activity: PostingActivity,
  title: string,
  description: string | null | undefined,
  category_id: string | null | undefined,
): Promise<EnrichedListingResponse> {
  const classification = await classifyListing(
    category_id ?? "",
    activity,
    { title, description: description ?? undefined },
  );

  await persistClassification(listing.id, classification, activity);

  // Notify the user — failure must not block listing creation.
  if (session.profile) {
    try {
      await createNotification({
        profileId: session.profile.id,
        title: "Listing submitted",
        message: `Your listing "${title}" has been submitted and is pending publication.`,
        type: "listing_submitted",
        relatedEntityId: listing.id,
      });
    } catch {
      // Notification failure is non-fatal.
    }
  }

  let pricingPreview: { tokenRate: number; creditCost: number; currency: string; bracket: unknown } | null = null;
  let paymentRequired = false;
  let creditCost = 0;

  if (classification.isCommercial && classification.bracket) {
    const rate = await getTokenRate(classification.bracket.id, activity);
    creditCost = rate.creditCost;
    pricingPreview = { tokenRate: rate.tokenRate, creditCost: rate.creditCost, currency: rate.currency, bracket: rate.bracket };
    paymentRequired = rate.tokenRate > 0;
  }

  const credits = await getCredits(session);
  const activeSubscription = session.profile
    ? await getActiveSubscription(session.profile.id).catch(() => null)
    : null;

  return {
    listing,
    classification,
    pricingPreview,
    paymentRequired,
    paymentOptions: {
      creditsAvailable: credits.totalRemaining,
      creditCost,
      subscriptionActive: activeSubscription !== null,
    },
  };
}