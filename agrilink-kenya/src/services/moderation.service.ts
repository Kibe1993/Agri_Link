import { getSupabaseServer, getSupabaseServiceRole } from "@/lib/supabase/server";
import { writeAuditLog } from "@/services/audit.service";
import { recordStatusChange } from "@/services/listing.service";
import { getPricingConfig } from "@/services/payment.service";
import type { ModerationQueueItem, ModerationQueueResult, ModerationDecisionInput } from "@/types/moderation.types";
import type { Listing, ListingStatus } from "@/types/listing.types";
import type { Database } from "@/types/database.types";
import type { Session } from "@/types/auth.types";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";
import { canTransition } from "@/lib/listing-state-machine";

export async function getModerationQueue(
  page = 1,
  pageSize = 20,
): Promise<ModerationQueueResult> {
  const supabase = await getSupabaseServer();
  const offset = (page - 1) * pageSize;

  const { data, count, error } = await supabase
    .from("listing")
    .select(
      `
        id,
        title,
        description,
        price,
        reference,
        created_at,
        status,
        moderation_status,
        category:category_id ( name ),
        seller:seller_profile_id ( full_name, account_type ),
        listing_image!left ( image_url, is_primary, display_order )
      `,
      { count: "exact" },
    )
    .eq("moderation_status", "pending_review")
    .order("created_at", { ascending: true })
    .range(offset, offset + pageSize - 1);

  if (error || !data) {
    return { items: [], total: 0, page, pageSize };
  }

  const items: ModerationQueueItem[] = (data as unknown[]).map((row) => {
    const r = row as Record<string, unknown>;
    const category = r.category as { name: string } | null;
    const seller = r.seller as { full_name: string | null; account_type: string } | null;
    const images = (r.listing_image as Array<{ image_url: string | null; is_primary: boolean; display_order: number }>) ?? [];
    const primaryImage = images.find((img) => img.is_primary) ?? images[0];

    return {
      id: r.id as string,
      title: r.title as string,
      description: r.description as string | null,
      price: Number(r.price),
      reference: r.reference as string,
      created_at: r.created_at as string,
      category_name: category?.name ?? "",
      seller_name: seller?.full_name ?? null,
      seller_account_type: seller?.account_type ?? "individual",
      primary_image_url: primaryImage?.image_url ?? null,
      status: r.status as string,
      moderation_status: r.moderation_status as string,
    };
  });

  return {
    items,
    total: count ?? 0,
    page,
    pageSize,
  };
}

export async function decide(
  session: Session,
  listingId: string,
  input: ModerationDecisionInput,
): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  if (session.role !== "admin" && session.role !== "moderator") {
    throw new AuthorizationError("Moderator or admin role required", 403);
  }

  const supabase = await getSupabaseServiceRole();

  const { data: listing, error: fetchError } = await supabase
    .from("listing")
    .select("*")
    .eq("id", listingId)
    .maybeSingle();

  if (fetchError || !listing) throw new NotFoundError("Listing not found");
  const listingRow = listing as Listing;

  let newStatus: ListingStatus;
  let newModerationStatus: string;
  let action: string;
  const details: Record<string, unknown> = { listing_title: listingRow.title };

  switch (input.decision) {
    case "approve":
      newStatus = "active";
      newModerationStatus = "approved";
      action = "moderation_approve";
      break;
    case "reject":
      newStatus = "rejected";
      newModerationStatus = "rejected";
      action = "moderation_reject";
      details.reason = input.reason ?? "No reason provided";
      break;
    case "corrections":
      newStatus = "draft";
      newModerationStatus = "corrections_requested";
      action = "moderation_corrections";
      details.notes = input.notes ?? "No notes provided";
      break;
    case "suspend":
      newStatus = "suspended";
      newModerationStatus = listingRow.moderation_status;
      action = "moderation_suspend";
      details.reason = input.reason ?? "No reason provided";
      break;
  }

  if (!canTransition(listingRow.status, newStatus)) {
    throw new AuthorizationError(`Cannot transition from ${listingRow.status} to ${newStatus}`, 422);
  }

  const updateValue: Database["public"]["Tables"]["listing"]["Update"] = {
    status: newStatus,
    moderation_status: newModerationStatus as Listing["moderation_status"],
  };

  if (input.decision === "approve") {
    const pricing = await getPricingConfig();
    const durationDays = pricing.get("listing_duration_days") ?? 30;
    updateValue.published_at = new Date().toISOString();
    updateValue.expires_at = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString();
  }

  const { error: updateError } = await supabase
    .from("listing")
    .update(updateValue)
    .eq("id", listingId);

  if (updateError) throw new Error(`Failed to update listing: ${updateError.message}`);

  await recordStatusChange(
    listingId,
    listingRow.status,
    newStatus,
    session.clerkUserId,
    input.reason ?? input.notes,
  );

  await writeAuditLog({
    admin_clerk_user_id: session.clerkUserId,
    action,
    entity_type: "listing",
    entity_id: listingId,
    details,
  });
}
