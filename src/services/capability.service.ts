import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import type { Capability } from "@/types/auth.types";
import type { Database } from "@/types/database.types";

type CapabilityInsert = Database["public"]["Tables"]["user_capability"]["Insert"];

export async function getCapabilities(
  profileId: string,
): Promise<Capability[]> {
  const supabase = await getSupabaseServiceRole();
  const { data, error } = await supabase
    .from("user_capability")
    .select("capability")
    .eq("profile_id", profileId);
  if (error) throw new Error(`Failed to get capabilities: ${error.message}`);
  return (data ?? []).map((r) => r.capability as Capability);
}

export async function addCapability(
  profileId: string,
  capability: Capability,
): Promise<void> {
  const supabase = await getSupabaseServiceRole();
  const insertValue: CapabilityInsert = { profile_id: profileId, capability };
  const { error } = await supabase
    .from("user_capability")
    .upsert(insertValue, { onConflict: "profile_id,capability" });
  if (error) throw new Error(`Failed to add capability: ${error.message}`);
}

export async function removeCapability(
  profileId: string,
  capability: Capability,
): Promise<void> {
  const supabase = await getSupabaseServiceRole();
  const { error } = await supabase
    .from("user_capability")
    .delete()
    .eq("profile_id", profileId)
    .eq("capability", capability);
  if (error) throw new Error(`Failed to remove capability: ${error.message}`);
}

export async function hasCapability(
  profileId: string,
  capability: Capability,
): Promise<boolean> {
  const supabase = await getSupabaseServiceRole();
  const { data, error } = await supabase
    .from("user_capability")
    .select("id")
    .eq("profile_id", profileId)
    .eq("capability", capability)
    .maybeSingle();
  if (error) throw new Error(`Failed to check capability: ${error.message}`);
  return data !== null;
}