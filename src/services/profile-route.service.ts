
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { getPublicProfile } from "@/services/unified-profile.service";
import type { ProfileRouteResult } from "@/types/unified-profile.types";
import type { Session } from "@/types/auth.types";
import { AuthorizationError } from "@/types/auth.types";

export async function resolveProfileRoute(
  username: string,
  session: Session | null,
): Promise<ProfileRouteResult> {
  const profile = await getPublicProfile(username);

  if (!profile.is_active && session?.profile?.username !== username) {
    throw new AuthorizationError("This profile is not available", 403);
  }

  const isOwner = session?.profile?.username === username;
  const viewMode = isOwner ? "owner" as const : "visitor" as const;

  return { profile, isOwner, viewMode };
}

export async function checkUsernameAvailability(
  username: string,
): Promise<{ available: boolean; suggestions: string[] }> {
  const supabase = await getSupabaseServiceRole();

  const { data } = await supabase
    .from("profile")
    .select("username")
    .eq("username", username)
    .maybeSingle();

  if (!data) {
    return { available: true, suggestions: [] };
  }

  const suggestions: string[] = [];
  for (const suffix of ["-agri", "-ke", "1", "2", "3"]) {
    const candidate = `${username}${suffix}`;
    const { data: existing } = await supabase
      .from("profile")
      .select("username")
      .eq("username", candidate)
      .maybeSingle();
    if (!existing) {
      suggestions.push(candidate);
      if (suggestions.length >= 3) break;
    }
  }

  return { available: false, suggestions };
}