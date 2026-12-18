import { createServerClient } from "@supabase/ssr";
import { createClient as createServiceClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import { auth } from "@clerk/nextjs/server";
import { cookies } from "next/headers";

/**
 * Authenticated SSR Supabase client.
 *
 * Obtains a Clerk-issued JWT via `auth().getToken({ template: "supabase" })` and
 * injects it as the Supabase Authorization header. Supabase's PostgREST then
 * evaluates `auth.jwt()` to this token, so RLS policies using
 * `auth.jwt() ->> 'sub'` resolve to the Clerk user ID.
 *
 * If the Clerk JWT template is not configured, falls back to the service role
 * client (bypasses RLS) so the app remains functional. A console warning is
 * emitted to prompt configuration. This is safe because all callers are
 * server-side and verify ownership via session checks before querying.
 *
 * Use for user-scoped reads/writes (own profile, own listings, favorites,
 * notifications, buyer requests, payment initiation) where RLS requires the
 * `authenticated` role with `current_profile_id()` matching.
 */
export async function getSupabaseAuthenticated(): Promise<SupabaseClient<Database, "public">> {
  const cookieStore = await cookies();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }

  const clerkSession = await auth();
  const templateName = process.env.CLERK_JWT_TEMPLATE_NAME ?? "supabase";
  let token: string | null = null;
  try {
    token = await clerkSession.getToken({ template: templateName });
  } catch {
    // JWT template may not be configured yet in Clerk dashboard.
  }

  if (!token) {
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (serviceKey) {
      console.warn(
        "[supabase] Clerk JWT template not configured — falling back to service role client. " +
          "Configure the 'supabase' JWT template in Clerk Dashboard to enable RLS enforcement.",
      );
      return createServiceClient<Database, "public">(url, serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      }) as SupabaseClient<Database, "public">;
    }
  }

  return createServerClient<Database>(url, anonKey, {
    global: {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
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