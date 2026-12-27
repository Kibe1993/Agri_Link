import { auth, currentUser, clerkClient } from "@clerk/nextjs/server";
import { verifyToken } from "@clerk/backend";
import { headers } from "next/headers";
import type { Session, Profile } from "@/types/auth.types";
import { AuthorizationError } from "@/types/auth.types";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { upsertProfileFromClerk, ensureProfileUsername } from "@/services/profile.service";

async function getSessionFromBearerToken(): Promise<Session | null> {
  try {
    const headerStore = await headers();
    const authHeader = headerStore.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) return null;

    const token = authHeader.slice(7);
    const secretKey = process.env.CLERK_SECRET_KEY;
    if (!secretKey) {
      console.error("[auth.service] CLERK_SECRET_KEY not configured for Bearer verification");
      return null;
    }

    const payload = await verifyToken(token, { secretKey });
    const userId = payload.sub;
    if (!userId) return null;

    const role = ((payload.publicMetadata as Record<string, unknown> | undefined)?.role as string | undefined) ?? null;

    const supabase = await getSupabaseAuthenticated();
    const { data } = await supabase
      .from("profile")
      .select("*")
      .eq("clerk_user_id", userId)
      .maybeSingle();

    let profile = (data as Profile | null) ?? null;

    // SE-5: Self-heal missing profile on bearer path (parity with cookie path)
    if (!profile) {
      console.log(`[auth.service] bearer path: no profile row for clerk_user_id=${userId} — self-healing`);
      try {
        const client = await clerkClient();
        const clerkUser = await client.users.getUser(userId);
        profile = await upsertProfileFromClerk({
          id: clerkUser.id,
          first_name: clerkUser.firstName ?? null,
          last_name: clerkUser.lastName ?? null,
          email_addresses: (clerkUser.emailAddresses ?? []).map((e) => ({ email_address: e.emailAddress })),
          phone_numbers: (clerkUser.phoneNumbers ?? []).map((p) => ({ phone_number: p.phoneNumber })),
          image_url: clerkUser.imageUrl ?? null,
        });
      } catch (error) {
        console.error("[auth.service] bearer path self-healing FAILED —", error);
      }
    }

    // Self-heal missing username (parity with cookie path)
    if (profile?.profile_completed && !profile.username) {
      console.log(`[auth.service] bearer path: onboarding complete but username missing for profile ${profile.id}`);
      try {
        const client = await clerkClient();
        const clerkUser = await client.users.getUser(userId);
        const username = await ensureProfileUsername(
          profile.id,
          userId,
          clerkUser.firstName ?? null,
        );
        if (username) {
          profile = { ...profile, username };
        }
      } catch (error) {
        console.error("[auth.service] bearer path username self-heal FAILED —", error);
      }
    }

    return {
      clerkUserId: userId,
      profile,
      role,
    };
  } catch (error) {
    console.error("[auth.service] Bearer token verification failed:", error);
    return null;
  }
}

export async function getSession(): Promise<Session | null> {
  const clerkSession = await auth();
  if (!clerkSession?.userId) {
    // Bearer-token fallback for mobile clients (additive — cookie path unchanged)
    return await getSessionFromBearerToken();
  }

  let clerkUser: Awaited<ReturnType<typeof currentUser>> = null;
  try {
    clerkUser = await currentUser();
  } catch (error) {
    console.error("[auth.service] currentUser() failed — treating as no Clerk user data:", error);
  }
  const role = (clerkUser?.publicMetadata?.role as string | undefined) ?? null;

  const supabase = await getSupabaseAuthenticated();
  const { data } = await supabase
    .from("profile")
    .select("*")
    .eq("clerk_user_id", clerkSession.userId)
    .maybeSingle();

  let profile = (data as Profile | null) ?? null;

  if (!profile && clerkUser) {
    console.log(`[auth.service] no profile row for clerk_user_id=${clerkSession.userId} — self-healing via upsertProfileFromClerk`);
    try {
      profile = await upsertProfileFromClerk({
        id: clerkUser.id,
        first_name: clerkUser.firstName ?? null,
        last_name: clerkUser.lastName ?? null,
        email_addresses: (clerkUser.emailAddresses ?? []).map((e) => ({ email_address: e.emailAddress })),
        phone_numbers: (clerkUser.phoneNumbers ?? []).map((p) => ({ phone_number: p.phoneNumber })),
        image_url: clerkUser.imageUrl ?? null,
      });
    } catch (error) {
      console.error("[auth.service] self-healing profile upsert FAILED —", error);
    }
  }

  if (profile?.profile_completed && !profile.username && clerkUser) {
    console.log(`[auth.service] onboarding complete but username missing for profile ${profile.id} — auto-generating`);
    try {
      const username = await ensureProfileUsername(
        profile.id,
        clerkSession.userId,
        clerkUser.firstName ?? null,
      );
      if (username) {
        profile = { ...profile, username };
      }
    } catch (error) {
      console.error("[auth.service] username auto-generation FAILED —", error);
    }
  }

  if (profile && !profile.profile_image_url && clerkUser?.imageUrl) {
    try {
      const serviceSupabase = await getSupabaseServiceRole();
      const { error: updateError } = await serviceSupabase
        .from("profile")
        .update({ profile_image_url: clerkUser.imageUrl })
        .eq("id", profile.id);
      if (!updateError) {
        profile = { ...profile, profile_image_url: clerkUser.imageUrl };
      }
    } catch (error) {
      console.error("[auth.service] avatar sync FAILED —", error);
    }
  }

  return {
    clerkUserId: clerkSession.userId,
    profile,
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