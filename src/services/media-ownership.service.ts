import type { Session } from "@/types/auth.types";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";
import type { EntityRef } from "@/types/media.types";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";

/**
 * Verifies that the session user owns the referenced entity.
 * Throws AuthorizationError (403) if not owner, NotFoundError (404) if missing.
 */
export async function verifyEntityOwnership(session: Session, entity: EntityRef): Promise<void> {
  if (!session.profile) {
    throw new AuthorizationError("Profile required", 403);
  }

  const supabase = await getSupabaseAuthenticated();

  if (entity.entityType === "listing") {
    const { data, error } = await supabase
      .from("listing")
      .select("seller_profile_id")
      .eq("id", entity.entityId)
      .maybeSingle();

    if (error) throw new NotFoundError("Listing not found");
    if (!data) throw new NotFoundError("Listing not found");
    if ((data as { seller_profile_id: string }).seller_profile_id !== session.profile.id) {
      throw new AuthorizationError("You do not own this listing", 403);
    }
    return;
  }

  if (entity.entityType === "service_offering") {
    const { data, error } = await supabase
      .from("service_offering")
      .select("provider_profile_id")
      .eq("id", entity.entityId)
      .maybeSingle();

    if (error) throw new NotFoundError("Service offering not found");
    if (!data) throw new NotFoundError("Service offering not found");
    if ((data as { provider_profile_id: string }).provider_profile_id !== session.profile.id) {
      throw new AuthorizationError("You do not own this service offering", 403);
    }
    return;
  }

  if (entity.entityType === "institutional_offering") {
    const { data, error } = await supabase
      .from("institutional_offering")
      .select("created_by")
      .eq("id", entity.entityId)
      .maybeSingle();

    if (error) throw new NotFoundError("Institutional offering not found");
    if (!data) throw new NotFoundError("Institutional offering not found");
    if ((data as { created_by: string }).created_by !== session.profile.id) {
      throw new AuthorizationError("You do not own this institutional offering", 403);
    }
    return;
  }
}