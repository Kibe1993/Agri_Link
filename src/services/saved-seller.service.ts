import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import type { SavedSeller } from "@/types/unified-profile.types";
import type { Session } from "@/types/auth.types";
import { AuthorizationError } from "@/types/auth.types";

export async function toggleSavedSeller(
  session: Session,
  sellerProfileId: string,
): Promise<{ saved: boolean }> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  if (session.profile.id === sellerProfileId) {
    throw new AuthorizationError("Cannot save yourself as a seller", 400);
  }

  const supabase = await getSupabaseAuthenticated();

  const { data: existing } = await supabase
    .from("saved_seller" as never)
    .select("id")
    .eq("profile_id", session.profile.id)
    .eq("seller_profile_id", sellerProfileId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("saved_seller" as never)
      .delete()
      .eq("profile_id", session.profile.id)
      .eq("seller_profile_id", sellerProfileId);

    if (error) throw new Error(`Failed to unsave seller: ${error.message}`);
    return { saved: false };
  }

  const { error } = await supabase
    .from("saved_seller" as never)
    .insert({
      profile_id: session.profile.id,
      seller_profile_id: sellerProfileId,
    });

  if (error) throw new Error(`Failed to save seller: ${error.message}`);
  return { saved: true };
}

export async function getSavedSellers(session: Session): Promise<SavedSeller[]> {
  if (!session.profile) return [];

  const supabase = await getSupabaseAuthenticated();
  const { data } = await supabase
    .from("saved_seller" as never)
    .select("*")
    .eq("profile_id", session.profile.id)
    .order("created_at", { ascending: false });

  return (data as unknown as SavedSeller[] | null) ?? [];
}