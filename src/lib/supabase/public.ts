import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import type { Database } from "@/types/database.types";

/**
 * Public anonymous SSR Supabase client.
 *
 * Uses the anon key with cookie-based session management. RLS-enforced.
 * Use for public/reference reads (active listings, categories, counties,
 * seller public profiles) where the `anon` role is granted access by RLS.
 *
 * Never use for user-scoped writes — those require {@link getSupabaseAuthenticated}.
 * Never use for privileged system operations — those require {@link getSupabaseServiceRole}.
 */
export async function getSupabasePublic(): Promise<SupabaseClient<Database, "public">> {
  const cookieStore = await cookies();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }
  return createServerClient<Database>(url, anonKey, {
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