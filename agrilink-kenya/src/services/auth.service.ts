import { auth, currentUser } from "@clerk/nextjs/server";
import type { Session, Profile } from "@/types/auth.types";
import { AuthorizationError } from "@/types/auth.types";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";

export async function getSession(): Promise<Session | null> {
  const clerkSession = await auth();
  if (!clerkSession?.userId) return null;

  const clerkUser = await currentUser();
  const role = (clerkUser?.publicMetadata?.role as string | undefined) ?? null;

  const supabase = await getSupabaseAuthenticated();
  const { data } = await supabase
    .from("profile")
    .select("*")
    .eq("clerk_user_id", clerkSession.userId)
    .maybeSingle();

  return {
    clerkUserId: clerkSession.userId,
    profile: (data as Profile | null) ?? null,
    role,
  };
}

export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (!session) throw new AuthorizationError("Authentication required", 401);
  return session;
}

export async function requireRole(session: Session, role: string): Promise<void> {
  if (session.role !== role) {
    throw new AuthorizationError(`Requires ${role} role`, 403);
  }
}

export async function requireOwnership(
  session: Session,
  resourceOwnerId: string,
): Promise<void> {
  if (session.clerkUserId !== resourceOwnerId) {
    throw new AuthorizationError("You do not own this resource", 403);
  }
}

export async function requireProfileOwnership(
  session: Session,
  resourceProfileId: string,
): Promise<void> {
  if (!session.profile || session.profile.id !== resourceProfileId) {
    throw new AuthorizationError("You do not own this resource", 403);
  }
}