import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { auth } from "@clerk/nextjs/server";
import { cookies } from "next/headers";
import type { Database } from "@/types/database.types";

/**
 * Authenticated SSR Supabase client.
 *
 * Obtains a Clerk-issued JWT via `auth().getToken({ template: "supabase" })` and
 * injects it as the Supabase Authorization header. Supabase's PostgREST then
 * evaluates `auth.jwt()` to this token, so RLS policies using
 * `auth.jwt() ->> 'sub'` resolve to the Clerk user ID.
 *
 * Use for user-scoped reads/writes (own profile, own listings, favorites,
 * notifications, buyer requests, payment initiation) where RLS requires the
 * `authenticated` role with `current_profile_id()` matching.
 *
 * Requires the Clerk JWT template named `supabase` to be configured in the
 * Clerk Dashboard (see IMPLEMENTATION_PROGRESS.md deployment checklist).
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
    // Degrade gracefully — Supabase client will use anon key only.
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