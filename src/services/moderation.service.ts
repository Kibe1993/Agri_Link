import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { writeAuditLog } from "@/services/audit.service";
import { createNotification } from "@/services/notification.service";

import { requirePermission } from "@/lib/permissions";
import { logError } from "@/lib/logger";
import type { ModerationQueueItem, ModerationQueueResult, ModerationDecisionInput, OfferingFamily } from "@/types/moderation.types";
import type { Listing, ListingStatus } from "@/types/listing.types";
import type { NotificationType } from "@/types/notification.types";
import type { Database } from "@/types/database.types";
import type { Session } from "@/types/auth.types";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";
import { canTransition } from "@/lib/listing-state-machine";

export async function getModerationQueue(
  page = 1,
  pageSize = 20,
  family?: OfferingFamily,
): Promise<ModerationQueueResult> {
  const supabase = await getSupabaseServiceRole();
  const offset = (page - 1) * pageSize;

  if (family === "service") {
    return getServiceOfferingModerationQueue(supabase, page, pageSize, offset);
  }
  if (family === "institutional") {
    return getInstitutionalOfferingModerationQueue(supabase, page, pageSize, offset);
  }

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
      family: "listing",
    };
  });

  return {
    items,
    total: count ?? 0,
    page,
    pageSize,
  };
}

async function getServiceOfferingModerationQueue(
  supabase: Awaited<ReturnType<typeof getSupabaseServiceRole>>,
  page: number,
  pageSize: number,
  offset: number,
): Promise<ModerationQueueResult> {
  const { data, count, error } = await supabase
    .from("service_offering")
    .select(
      `
        id,
        title,
        description,
        price,
        slug,
        created_at,
        status,
        moderation_status,
        category:category_id ( name ),
        provider:provider_profile_id ( full_name, account_type )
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
    const provider = r.provider as { full_name: string | null; account_type: string } | null;
    return {
      id: r.id as string,
      title: r.title as string,
      description: r.description as string | null,
      price: Number(r.price),
      reference: r.slug as string,
      created_at: r.created_at as string,
      category_name: category?.name ?? "",
      seller_name: provider?.full_name ?? null,
      seller_account_type: provider?.account_type ?? "professional",
      primary_image_url: null,
      status: r.status as string,
      moderation_status: r.moderation_status as string,
      family: "service",
    };
  });

  return { items, total: count ?? 0, page, pageSize };
}

async function getInstitutionalOfferingModerationQueue(
  supabase: Awaited<ReturnType<typeof getSupabaseServiceRole>>,
  page: number,
  pageSize: number,
  offset: number,
): Promise<ModerationQueueResult> {
  const { data, count, error } = await supabase
    .from("institutional_offering")
    .select(
      `
        id,
        title,
        description,
        slug,
        created_at,
        status,
        moderation_status,
        category:category_id ( name ),
        organisation:organisation_id ( name )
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
    const org = r.organisation as { name: string } | null;
    return {
      id: r.id as string,
      title: r.title as string,
      description: r.description as string | null,
      price: 0,
      reference: r.slug as string,
      created_at: r.created_at as string,
      category_name: category?.name ?? "",
      seller_name: org?.name ?? null,
      seller_account_type: "institution",
      primary_image_url: null,
      status: r.status as string,
      moderation_status: r.moderation_status as string,
      family: "institutional",
    };
  });

  return { items, total: count ?? 0, page, pageSize };
}

export async function decide(
  session: Session,
  listingId: string,
  input: ModerationDecisionInput,
): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  requirePermission(session, "moderation:decide");

  const supabase = await getSupabaseServiceRole();

  const { data: listing, error: fetchError } = await supabase
    .from("listing")
    .select("*")
    .eq("id", listingId)
    .maybeSingle();

  if (fetchError || !listing) throw new NotFoundError("Listing not found");
  const listingRow = listing as unknown as Listing;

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
      newStatus = "corrections_requested";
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

  if (input.decision === "approve") {
    const bypassReason = input.reason ?? "Admin moderation approval";
    const { error: rpcError } = await supabase.rpc("authorise_publication", {
      p_listing_id: listingId,
      p_profile_id: session.profile.id,
      p_actor: session.clerkUserId,
      p_method: "admin_exemption",
      p_bypass_reason: bypassReason,
    });
    if (rpcError) throw new Error(`Failed to approve listing: ${rpcError.message}`);
  } else {
    if (!canTransition(listingRow.status, newStatus)) {
      throw new AuthorizationError(`Cannot transition from ${listingRow.status} to ${newStatus}`, 422);
    }

    const { error: rpcError } = await supabase.rpc("transition_listing_status", {
      p_listing_id: listingId,
      p_new_status: newStatus,
      p_actor: session.clerkUserId,
      p_reason: input.reason ?? input.notes ?? undefined,
    });
    if (rpcError) throw new Error(`Failed to transition listing status: ${rpcError.message}`);

    const updateValue: Database["public"]["Tables"]["listing"]["Update"] = {
      moderation_status: newModerationStatus as Listing["moderation_status"],
    };

    const { error: updateError } = await supabase
      .from("listing")
      .update(updateValue)
      .eq("id", listingId);

    if (updateError) throw new Error(`Failed to update listing: ${updateError.message}`);
  }

  await writeAuditLog({
    admin_clerk_user_id: session.clerkUserId,
    action,
    entity_type: "listing",
    entity_id: listingId,
    before: { status: listingRow.status, moderation_status: listingRow.moderation_status },
    after: { status: newStatus, moderation_status: newModerationStatus },
    reason: input.reason ?? input.notes ?? null,
    details,
  });

  const notificationMap: Record<ModerationDecisionInput["decision"], { type: NotificationType; title: string; message: string }> = {
    approve: {
      type: "moderation_approved",
      title: "Listing approved",
      message: `Your listing "${listingRow.title}" has been approved and is now live.`,
    },
    reject: {
      type: "moderation_rejected",
      title: "Listing rejected",
      message: `Your listing "${listingRow.title}" was rejected. Reason: ${input.reason ?? "Not specified"}`,
    },
    corrections: {
      type: "corrections_requested",
      title: "Corrections requested",
      message: `Your listing "${listingRow.title}" requires corrections. Notes: ${input.notes ?? "Not specified"}`,
    },
    suspend: {
      type: "account_event",
      title: "Listing suspended",
      message: `Your listing "${listingRow.title}" has been suspended. Reason: ${input.reason ?? "Not specified"}`,
    },
  };

  const notif = notificationMap[input.decision];
  await createNotification({
    profileId: listingRow.seller_profile_id,
    title: notif.title,
    message: notif.message,
    type: notif.type,
    relatedEntityId: listingId,
  });

  if (input.decision === "approve") {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL;
    const cronSecret = process.env.CRON_SECRET;
    if (appUrl && cronSecret) {
      void fetch(
        `${appUrl}/api/cron/match-saved-searches?listing_id=${listingId}`,
        { headers: { Authorization: `Bearer ${cronSecret}` } },
      ).catch((err) => {
        logError("saved_search.fire_and_forget.failed", {
          listing_id: listingId,
          error: err instanceof Error ? err.message : "unknown",
        });
      });
    }
  }
}
type OfferingModerationRow = {
  id: string;
  title: string;
  status: string;
  moderation_status: string;
  provider_profile_id: string | null;
  organisation_id: string | null;
  created_by: string | null;
};

function resolveOfferingModerationStatus(
  decision: ModerationDecisionInput["decision"],
  currentModerationStatus: string,
): { newStatus: Database["public"]["Enums"]["offering_status_enum"]; newModerationStatus: string; action: string } {
  switch (decision) {
    case "approve":
      return { newStatus: "active", newModerationStatus: "approved", action: "moderation_approve" };
    case "reject":
      return { newStatus: "rejected", newModerationStatus: "rejected", action: "moderation_reject" };
    case "corrections":
      return { newStatus: "pending_review", newModerationStatus: "corrections_requested", action: "moderation_corrections" };
    case "suspend":
      return { newStatus: "suspended", newModerationStatus: currentModerationStatus, action: "moderation_suspend" };
  }
}

export async function decideServiceOffering(
  session: Session,
  offeringId: string,
  input: ModerationDecisionInput,
): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  requirePermission(session, "moderation:decide");

  const supabase = await getSupabaseServiceRole();
  const { data: offering, error: fetchError } = await supabase
    .from("service_offering")
    .select("id, title, status, moderation_status, provider_profile_id, organisation_id")
    .eq("id", offeringId)
    .maybeSingle();

  if (fetchError || !offering) throw new NotFoundError("Service offering not found");
  const offeringRow = offering as OfferingModerationRow;

  const { newStatus, newModerationStatus, action } = resolveOfferingModerationStatus(
    input.decision,
    offeringRow.moderation_status,
  );

  const { error: rpcError } = await supabase.rpc("transition_service_offering_status", {
    p_offering_id: offeringId,
    p_new_status: newStatus,
    p_actor: session.clerkUserId,
    p_reason: input.reason ?? input.notes ?? undefined,
  });
  if (rpcError) throw new Error(`Failed to transition service offering status: ${rpcError.message}`);

  const updateValue: Database["public"]["Tables"]["service_offering"]["Update"] = {
    moderation_status: newModerationStatus as Database["public"]["Enums"]["moderation_status_enum"],
  };
  if (input.decision === "approve") {
    updateValue.published_at = new Date().toISOString();
  }

  const { error: updateError } = await supabase
    .from("service_offering")
    .update(updateValue)
    .eq("id", offeringId);
  if (updateError) throw new Error(`Failed to update service offering: ${updateError.message}`);

  await writeAuditLog({
    admin_clerk_user_id: session.clerkUserId,
    action,
    entity_type: "service_offering",
    entity_id: offeringId,
    before: { status: offeringRow.status, moderation_status: offeringRow.moderation_status },
    after: { status: newStatus, moderation_status: newModerationStatus },
    reason: input.reason ?? input.notes ?? null,
  });

  if (offeringRow.provider_profile_id) {
    await createNotification({
      profileId: offeringRow.provider_profile_id,
      title: `Service offering ${input.decision}`,
      message: `Your service offering "${offeringRow.title}" was ${input.decision}.`,
      type: "account_event",
      relatedEntityId: offeringId,
    });
  }
}

export async function decideInstitutionalOffering(
  session: Session,
  offeringId: string,
  input: ModerationDecisionInput,
): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  requirePermission(session, "moderation:decide");

  const supabase = await getSupabaseServiceRole();
  const { data: offering, error: fetchError } = await supabase
    .from("institutional_offering")
    .select("id, title, status, moderation_status, created_by, organisation_id")
    .eq("id", offeringId)
    .maybeSingle();

  if (fetchError || !offering) throw new NotFoundError("Institutional offering not found");
  const offeringRow = offering as OfferingModerationRow;

  const { newStatus, newModerationStatus, action } = resolveOfferingModerationStatus(
    input.decision,
    offeringRow.moderation_status,
  );

  const { error: rpcError } = await supabase.rpc("transition_institutional_offering_status", {
    p_offering_id: offeringId,
    p_new_status: newStatus,
    p_actor: session.clerkUserId,
    p_reason: input.reason ?? input.notes ?? undefined,
  });
  if (rpcError) throw new Error(`Failed to transition institutional offering status: ${rpcError.message}`);

  const updateValue: Database["public"]["Tables"]["institutional_offering"]["Update"] = {
    moderation_status: newModerationStatus as Database["public"]["Enums"]["moderation_status_enum"],
  };
  if (input.decision === "approve") {
    updateValue.published_at = new Date().toISOString();
  }

  const { error: updateError } = await supabase
    .from("institutional_offering")
    .update(updateValue)
    .eq("id", offeringId);
  if (updateError) throw new Error(`Failed to update institutional offering: ${updateError.message}`);

  await writeAuditLog({
    admin_clerk_user_id: session.clerkUserId,
    action,
    entity_type: "institutional_offering",
    entity_id: offeringId,
    before: { status: offeringRow.status, moderation_status: offeringRow.moderation_status },
    after: { status: newStatus, moderation_status: newModerationStatus },
    reason: input.reason ?? input.notes ?? null,
  });

  if (offeringRow.provider_profile_id) {
    await createNotification({
      profileId: offeringRow.provider_profile_id,
      title: `Institutional offering ${input.decision}`,
      message: `Your institutional offering "${offeringRow.title}" was ${input.decision}.`,
      type: "account_event",
      relatedEntityId: offeringId,
    });
  }
}