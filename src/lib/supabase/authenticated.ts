import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import { auth } from "@clerk/nextjs/server";
import { cookies, headers } from "next/headers";

/**
 * Authenticated SSR Supabase client using Clerk Third-Party Auth.
 *
 * Obtains a Clerk-issued JWT and injects it as the Supabase Authorization
 * header. Supabase's PostgREST then evaluates `auth.jwt()` to this token,
 * so RLS policies using `auth.jwt() ->> 'sub'` resolve to the Clerk user ID.
 *
 * Token resolution order:
 *   1. `getToken({ template: "supabase" })` — custom JWT template if configured
 *      in Clerk Dashboard (adds `role: "authenticated"` claim explicitly).
 *   2. `getToken()` — default Clerk session JWT. Works with Supabase Third-Party
 *      Auth enabled, which maps the Clerk `sub` to the authenticated role.
 *
 * Both tokens have `sub` = Clerk user ID, matching the `clerk_user_id` column
 * used in RLS policies (migration 15).
 *
 * Use for user-scoped reads/writes (own profile, own listings, favorites,
 * notifications, buyer requests, payment initiation) where RLS requires the
 * `authenticated` role.
 */
export async function getSupabaseAuthenticated(): Promise<SupabaseClient<Database, "public">> {
  const cookieStore = await cookies();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }

  const clerkSession = await auth();
  if (!clerkSession?.userId) {
    // Bearer-token fallback for mobile clients (additive — cookie path unchanged)
    const headerStore = await headers();
    const authHeader = headerStore.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      const bearerToken = authHeader.slice(7);
      return createServerClient<Database>(url, anonKey, {
        global: {
          headers: { Authorization: `Bearer ${bearerToken}` },
        },
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) => {
                cookieStore.set(name, value, options);
              });
            } catch {
              // Called from a Server Component — safe to ignore in Route Handlers.
            }
          },
        },
      });
    }
    throw new Error("User not authenticated — no Clerk session or Bearer token");
  }

  const templateName = process.env.CLERK_JWT_TEMPLATE_NAME ?? "supabase";

  let token: string | null = null;

  try {
    token = await clerkSession.getToken({ template: templateName });
  } catch {
    // JWT template not configured — try default Clerk session token below.
  }

  if (!token) {
    try {
      token = await clerkSession.getToken();
    } catch {
      // Default token also unavailable — will throw below.
    }
  }

  if (!token) {
    throw new Error(
      "Failed to obtain Clerk session token for Supabase authentication. " +
        "Ensure Clerk Third-Party Auth is enabled in Supabase and the user is signed in.",
    );
  }

  return createServerClient<Database>(url, anonKey, {
    global: {
      headers: { Authorization: `Bearer ${token}` },
    },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component — safe to ignore in Route Handlers.
        }
      },
    },
  });
}